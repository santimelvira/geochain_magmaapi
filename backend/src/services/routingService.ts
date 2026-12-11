import { getServerEnv } from "../config/env";
import {
  analyzeRouteWarnings,
  buildAvoidMultiPolygon,
  computeDetourWaypoints,
  findIntersectingVerifiedClosures,
  isEligibleForRouteAvoidance,
} from "../lib/geo/spatial";
import type {
  Coordinate,
  NormalizedHazardEvent,
  RoadConditionReport,
  RouteCandidate,
  RoutePlanResponse,
  RouteRequestInput,
  RouteVisualStatus,
} from "../types";

export class RoutingServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "RoutingServiceError";
    this.statusCode = statusCode;
  }
}

export class RoutingProviderUnavailableError extends RoutingServiceError {
  constructor(message: string) {
    super(message, 502);
    this.name = "RoutingProviderUnavailableError";
  }
}

interface OrsGeoJsonFeature {
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
  properties: {
    summary?: {
      distance?: number;
      duration?: number;
    };
  };
}

interface RawRoutePath {
  coords: [number, number][];
  distanceKm: number;
  durationMin: number;
  isAvoidedDetour?: boolean;
}

const ORS_REQUEST_TIMEOUT_MS = 10_000;
const OSRM_REQUEST_TIMEOUT_MS = 8_000;

async function fetchOpenRouteService(
  input: RouteRequestInput,
  avoidPolygons: { type: "MultiPolygon"; coordinates: number[][][][] } | null
): Promise<RawRoutePath[]> {
  const env = getServerEnv();
  if (!env.orsApiKey) return [];

  const body: Record<string, unknown> = {
    coordinates: [
      [input.origin.lng, input.origin.lat],
      [input.destination.lng, input.destination.lat],
    ],
    alternative_routes: { target_count: 2, weight_factor: 1.5, share_factor: 0.6 },
  };

  if (avoidPolygons) {
    body.options = { avoid_polygons: avoidPolygons };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ORS_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${env.orsBaseUrl}/v2/directions/driving-car/geojson`, {
      method: "POST",
      headers: {
        Authorization: env.orsApiKey,
        "Content-Type": "application/json",
        Accept: "application/geo+json, application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(
        `[geochain-backend] OpenRouteService merespons HTTP ${res.status}; beralih ke fallback OSRM.`
      );
      return [];
    }
    const json = (await res.json()) as { features?: OrsGeoJsonFeature[] };
    return (json.features ?? []).map((f) => ({
      coords: f.geometry.coordinates,
      distanceKm: Number(((f.properties.summary?.distance ?? 0) / 1000).toFixed(2)),
      durationMin: Math.max(1, Math.round((f.properties.summary?.duration ?? 0) / 60)),
      isAvoidedDetour: Boolean(avoidPolygons),
    }));
  } catch (err) {
    console.warn(
      `[geochain-backend] Permintaan OpenRouteService gagal: ${
        err instanceof Error ? err.message : "unknown error"
      }`
    );
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOsrmPath(
  waypoints: Coordinate[],
  alternatives = true
): Promise<RawRoutePath[]> {
  const coordStr = waypoints.map((w) => `${w.lng},${w.lat}`).join(";");
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&alternatives=${alternatives}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: { coordinates: [number, number][] };
      }>;
    };
    return (json.routes ?? [])
      .filter((r) => Array.isArray(r.geometry?.coordinates) && r.geometry.coordinates.length >= 2)
      .map((r) => ({
        coords: r.geometry.coordinates,
        distanceKm: Number((r.distance / 1000).toFixed(2)),
        durationMin: Math.max(1, Math.round(r.duration / 60)),
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function planEmergencyRoute(
  input: RouteRequestInput,
  hazards: NormalizedHazardEvent[],
  reports: RoadConditionReport[]
): Promise<RoutePlanResponse> {
  const now = Date.now();
  const activeVerified = reports.filter((r) => isEligibleForRouteAvoidance(r, now));
  const activeUnverified = reports.filter(
    (r) =>
      (r.status === "Pending" || r.status === "Needs Confirmation") &&
      Date.parse(r.expiresAt) > now
  );

  const avoidInfo = input.avoidVerifiedClosures
    ? buildAvoidMultiPolygon(activeVerified, now)
    : { polygons: null, usedIds: [] as string[] };

  const limitations: string[] = [
    "Estimasi waktu tempuh bukan jaminan kondisi lalu lintas atau akses kendaraan darurat di lapangan.",
    "Tidak ada rute yang dinyatakan 100% aman; petugas lapangan tetap memegang keputusan akhir.",
  ];

  let provider: RouteCandidate["provider"] = "OpenRouteService";
  let rawRoutes: RawRoutePath[] = [];

  if (avoidInfo.polygons) {
    const [avoidedRoutes, directBaseline] = await Promise.all([
      fetchOpenRouteService(input, avoidInfo.polygons),
      fetchOpenRouteService(input, null),
    ]);
    if (avoidedRoutes.length > 0) {
      rawRoutes = [...avoidedRoutes];
      for (const base of directBaseline) {
        if (findIntersectingVerifiedClosures(base.coords, activeVerified, now).length > 0) {
          rawRoutes.push({ ...base, isAvoidedDetour: false });
          break;
        }
      }
    }
  } else {
    rawRoutes = await fetchOpenRouteService(input, null);
  }

  if (rawRoutes.length === 0) {
    provider = "OSRM (Open-Source)";
    const baseOsrm = await fetchOsrmPath([input.origin, input.destination], true);
    rawRoutes = [...baseOsrm];

    // Jika rute langsung OSRM memotong penutupan Verified & penghindaran aktif, cari rute jalan nyata via detour bertingkat
    if (input.avoidVerifiedClosures && baseOsrm.length > 0) {
      const hasClearRoute = baseOsrm.some(
        (r) => findIntersectingVerifiedClosures(r.coords, activeVerified, now).length === 0
      );

      if (!hasClearRoute) {
        const hitClosures = findIntersectingVerifiedClosures(baseOsrm[0].coords, activeVerified, now);
        if (hitClosures.length > 0) {
          for (const offsetKm of [2.5, 4.0, 6.0]) {
            const [wpLeft, wpRight] = computeDetourWaypoints(
              input.origin,
              input.destination,
              hitClosures[0],
              offsetKm
            );
            const [detourLeft, detourRight] = await Promise.all([
              fetchOsrmPath([input.origin, wpLeft, input.destination], false),
              fetchOsrmPath([input.origin, wpRight, input.destination], false),
            ]);

            const clearDetours = [...detourLeft, ...detourRight].filter(
              (c) => findIntersectingVerifiedClosures(c.coords, activeVerified, now).length === 0
            );
            if (clearDetours.length > 0) {
              for (const det of clearDetours) {
                rawRoutes.push({ ...det, isAvoidedDetour: true });
              }
              break;
            }
          }
        }
      }

      if (avoidInfo.usedIds.length > 0) {
        limitations.push(
          "Menggunakan jaringan jalan OSRM Open-Source: jalur terdampak jalan rusak ditampilkan merah titik-titik sebagai pembanding terhadap rute pengalihan bebas hambatan."
        );
      }
    }
  }

  // Aturan tegas PAGE_SPECIFICATION: Jangan pernah membuat geometri rute garis lurus palsu saat layanan gagal!
  if (rawRoutes.length === 0) {
    throw new RoutingProviderUnavailableError(
      "Layanan perutean jalan (OpenRouteService & OSRM) tidak dapat mengembalikan geometri rute jalan yang valid saat ini. Sistem tidak membuat geometri rute tiruan demi keselamatan operasi."
    );
  }

  const evaluated = rawRoutes.map((rt) => {
    const crossedClosures = findIntersectingVerifiedClosures(rt.coords, activeVerified, now);
    const warnings = analyzeRouteWarnings(rt.coords, hazards, reports, now);
    const isDamaged = crossedClosures.length > 0;
    return {
      rt,
      crossedClosures,
      warnings,
      isDamaged,
    };
  });

  evaluated.sort((a, b) => {
    if (a.isDamaged !== b.isDamaged) return a.isDamaged ? 1 : -1;
    if (a.rt.durationMin !== b.rt.durationMin) return a.rt.durationMin - b.rt.durationMin;
    return a.rt.distanceKm - b.rt.distanceKm;
  });

  const deduped: typeof evaluated = [];
  for (const item of evaluated) {
    const exists = deduped.some(
      (d) =>
        d.isDamaged === item.isDamaged &&
        Math.abs(d.rt.distanceKm - item.rt.distanceKm) < 0.15
    );
    if (!exists) deduped.push(item);
  }

  const clearCandidatesCount = deduped.filter((d) => !d.isDamaged).length;
  if (clearCandidatesCount === 0) {
    limitations.push(
      "PERHATIAN: Penyedia layanan routing belum menemukan rute alternatif yang sepenuhnya menghindari penutupan jalan terverifikasi pada koridor ini."
    );
  } else if (clearCandidatesCount === 1) {
    limitations.push(
      "Penyedia layanan routing hanya mengembalikan satu rute bebas penutupan terverifikasi (tidak tersedia rute alternatif cadangan tambahan)."
    );
  }

  let recommendedAssigned = false;
  let altIndex = 1;

  const routes: RouteCandidate[] = deduped.slice(0, 3).map((item, idx) => {
    let routeStatus: RouteVisualStatus;
    let label: string;
    let advisorySummary: string;

    if (item.isDamaged) {
      routeStatus = "affected_damaged";
      label = "Jalur Terdampak / Jalan Rusak (Hindari)";
      advisorySummary = `PERINGATAN JALUR RUSAK: Memotong ${item.crossedClosures.length} titik hambatan jalan terverifikasi (${item.crossedClosures
        .map((c) => c.roadName)
        .join(", ")}). Ditampilkan di peta hanya sebagai pembanding jalur yang harus dihindari.`;
    } else if (!recommendedAssigned) {
      recommendedAssigned = true;
      routeStatus = "recommended_fastest";
      label = "Rute Tercepat Bebas Hambatan (Rekomendasi)";
      const warnCount = item.warnings.length;
      advisorySummary =
        warnCount > 0
          ? `Rute tercepat yang bebas dari penutupan jalan terverifikasi, dengan ${warnCount} catatan kewaspadaan di sekitar koridor.`
          : "Rute tercepat yang tidak memotong penutupan jalan terverifikasi maupun zona inti bahaya aktif pada waktu kalkulasi.";
    } else {
      routeStatus = "alternative_clear";
      label = `Rute Alternatif Cadangan ${altIndex++}`;
      advisorySummary =
        "Jalur alternatif cadangan yang juga bebas dari penutupan jalan terverifikasi apabila rute utama padat.";
    }

    return {
      id: `route-${idx + 1}`,
      label,
      routeStatus,
      isAlternative: routeStatus !== "recommended_fastest",
      provider,
      distanceKm: item.rt.distanceKm,
      durationMin: item.rt.durationMin,
      geometry: item.rt.coords,
      avoidedClosureIds: item.isDamaged ? [] : avoidInfo.usedIds,
      warnings: item.warnings,
      advisorySummary,
    };
  });

  return {
    missionType: input.missionType,
    origin: input.origin,
    destination: input.destination,
    generatedAt: new Date().toISOString(),
    verifiedClosuresConsidered: activeVerified.length,
    unverifiedReportsNoted: activeUnverified.length,
    routes,
    limitations,
  };
}
