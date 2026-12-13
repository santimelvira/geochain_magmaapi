import { getServerEnv } from "../config/env";
import {
  analyzeRouteWarnings,
  buildAvoidMultiPolygon,
  computeDetourWaypoints,
  findIntersectingVerifiedClosures,
  isEligibleForRouteAvoidance,
} from "../lib/geo/spatial";
import { analyzeRouteTerrainProfile } from "./elevationService";
import type {
  Coordinate,
  NormalizedHazardEvent,
  RoadConditionReport,
  RouteCandidate,
  RouteHazardWarning,
  RouteImpactLevel,
  RoutePlanResponse,
  RouteRequestInput,
  RouteTerrainProfile,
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

const ORS_REQUEST_TIMEOUT_MS = 8_000;
const OSRM_REQUEST_TIMEOUT_MS = 5_000;
const EXTRA_PROBE_BUDGET_MS = 8_000;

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
    alternative_routes: { target_count: 3, weight_factor: 1.6, share_factor: 0.6 },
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
  const altParam = alternatives ? "3" : "false";
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&alternatives=${altParam}`;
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

/**
 * Membuat titik bantu lateral di kiri & kanan titik tengah koridor (origin -> destination)
 * untuk menghasilkan pilihan rute alternatif ke-2 dan ke-3 berbasis jaringan jalan nyata OSRM.
 */
function computeCorridorLateralWaypoints(
  origin: Coordinate,
  destination: Coordinate,
  offsetKm: number
): [Coordinate, Coordinate] {
  const midLat = (origin.lat + destination.lat) / 2;
  const midLng = (origin.lng + destination.lng) / 2;
  const dLat = destination.lat - origin.lat;
  const dLng = destination.lng - origin.lng;
  const norm = Math.hypot(dLat, dLng) || 1;
  const perpLat = -dLng / norm;
  const perpLng = dLat / norm;
  const degOffset = offsetKm / 111.32;

  return [
    {
      lat: Number((midLat + perpLat * degOffset).toFixed(5)),
      lng: Number((midLng + perpLng * degOffset).toFixed(5)),
    },
    {
      lat: Number((midLat - perpLat * degOffset).toFixed(5)),
      lng: Number((midLng - perpLng * degOffset).toFixed(5)),
    },
  ];
}

function summarizeHazardTypes(warnings: RouteHazardWarning[]): string[] {
  const types = new Set<string>();
  for (const w of warnings) {
    if (w.sourceType === "verified_closure") types.add("Kerusakan Terkonfirmasi (Verified)");
    else if (w.sourceType === "unverified_report") types.add("Laporan Lapangan (Pending)");
    else if (w.sourceType === "terrain_steep_slope") types.add("Lereng Curam / Potensi Longsor (DEM)");
    else if (w.sourceType === "magma_proximity") types.add("Zona Bahaya Geologi MAGMA");
  }
  return Array.from(types);
}

function computeImpactLevel(
  confirmedDamageCount: number,
  warnings: RouteHazardWarning[],
  terrain: RouteTerrainProfile
): RouteImpactLevel {
  if (
    confirmedDamageCount > 0 ||
    warnings.some((w) => w.severity === "critical") ||
    terrain.verySteepSegmentCount >= 2
  ) {
    return "tinggi";
  }
  if (
    warnings.some((w) => w.severity === "warning") ||
    terrain.steepSegmentCount > 0 ||
    warnings.length >= 2
  ) {
    return "sedang";
  }
  return "rendah";
}

function computeRiskScore(
  confirmedDamageCount: number,
  warnings: RouteHazardWarning[],
  terrain: RouteTerrainProfile
): number {
  let score = confirmedDamageCount * 100;
  for (const w of warnings) {
    if (w.severity === "critical") score += 45;
    else if (w.severity === "warning") score += 20;
    else score += 6;
  }
  score += terrain.verySteepSegmentCount * 15 + terrain.steepSegmentCount * 6;
  return score;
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
    "Warning otomatis (radius MAGMA & kemiringan DEM) menunjukkan potensi dampak, bukan bukti kerusakan fisik aktual.",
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

    if (baseOsrm.length > 0) {
      // 1. Jika rute langsung memotong penutupan Verified & penghindaran aktif, cari detour di sekitar penutupan
      if (input.avoidVerifiedClosures) {
        const hasClearRoute = baseOsrm.some(
          (r) => findIntersectingVerifiedClosures(r.coords, activeVerified, now).length === 0
        );

        if (!hasClearRoute) {
          const hitClosures = findIntersectingVerifiedClosures(
            baseOsrm[0].coords,
            activeVerified,
            now
          );
          if (hitClosures.length > 0) {
            for (const offsetKm of [3.0, 5.5]) {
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
      }

      // 2. Pastikan tersedia hingga 3 alternatif rute nyata untuk dibandingkan jika anggaran waktu masih cukup
      if (rawRoutes.length < 3 && Date.now() - now < EXTRA_PROBE_BUDGET_MS) {
        const [latLeft, latRight] = computeCorridorLateralWaypoints(
          input.origin,
          input.destination,
          2.8
        );
        const [altLeft, altRight] = await Promise.all([
          fetchOsrmPath([input.origin, latLeft, input.destination], false),
          fetchOsrmPath([input.origin, latRight, input.destination], false),
        ]);
        rawRoutes.push(...altLeft, ...altRight);
      }
    }
  }

  // Jangan pernah membuat geometri rute garis lurus palsu saat layanan gagal!
  if (rawRoutes.length === 0) {
    throw new RoutingProviderUnavailableError(
      "Layanan perutean jalan (OpenRouteService & OSRM) tidak dapat mengembalikan geometri rute jalan yang valid saat ini. Sistem tidak membuat geometri rute tiruan demi keselamatan operasi."
    );
  }

  // Deduplikasi awal sebelum panggilan DEM agar hemat kuota & latensi
  const uniqueRaw: RawRoutePath[] = [];
  for (const rt of rawRoutes) {
    const isDup = uniqueRaw.some(
      (u) =>
        Math.abs(u.distanceKm - rt.distanceKm) < 0.2 &&
        Math.abs(u.durationMin - rt.durationMin) <= 1
    );
    if (!isDup) uniqueRaw.push(rt);
  }
  const topCandidates = uniqueRaw.slice(0, 3);

  // Evaluasi paralel: bahaya MAGMA + laporan jalan + profil elevasi DEM (Open-Meteo Copernicus DEM)
  const evaluated = await Promise.all(
    topCandidates.map(async (rt) => {
      const crossedClosures = findIntersectingVerifiedClosures(rt.coords, activeVerified, now);
      const baseWarnings = analyzeRouteWarnings(rt.coords, hazards, reports, now).map((w) => ({
        ...w,
        isAutomaticWarning: w.sourceType !== "verified_closure",
      }));
      const { profile: terrainProfile, terrainWarnings } = await analyzeRouteTerrainProfile(
        rt.coords
      );
      const warnings = [...baseWarnings, ...terrainWarnings];
      const confirmedDamageCount = crossedClosures.length;
      const autoWarningCount = warnings.filter((w) => w.isAutomaticWarning).length;
      const isDamaged = confirmedDamageCount > 0;
      const impactLevel = computeImpactLevel(confirmedDamageCount, warnings, terrainProfile);
      const riskScore = computeRiskScore(confirmedDamageCount, warnings, terrainProfile);
      const detectedHazardTypes = summarizeHazardTypes(warnings);

      return {
        rt,
        crossedClosures,
        warnings,
        terrainProfile,
        confirmedDamageCount,
        autoWarningCount,
        isDamaged,
        impactLevel,
        riskScore,
        detectedHazardTypes,
      };
    })
  );

  // Pilih hingga 3 kandidat berbeda untuk perbandingan bersamaan:
  // 1) Rute Tercepat (berdasarkan waktu tempuh terpendek)
  // 2) Rute Lebih Aman (risiko terendah & bebas kerusakan terkonfirmasi)
  // 3) Rute Alternatif Lain (kandidat terbaik berikutnya)
  const byFastest = [...evaluated].sort(
    (a, b) => a.rt.durationMin - b.rt.durationMin || a.rt.distanceKm - b.rt.distanceKm
  );
  const bySafest = [...evaluated].sort(
    (a, b) => a.riskScore - b.riskScore || a.rt.durationMin - b.rt.durationMin
  );

  const picked: Array<{ item: (typeof evaluated)[number]; role: "fastest" | "safer" | "other" }> =
    [];
  const usedSet = new Set<(typeof evaluated)[number]>();

  const safest = bySafest[0];
  const fastest = byFastest[0];

  if (fastest === safest) {
    picked.push({ item: fastest, role: "fastest" });
    usedSet.add(fastest);
    const nextSafe = bySafest.find((x) => !usedSet.has(x));
    if (nextSafe) {
      picked.push({ item: nextSafe, role: "safer" });
      usedSet.add(nextSafe);
    }
  } else {
    picked.push({ item: fastest, role: "fastest" });
    usedSet.add(fastest);
    picked.push({ item: safest, role: "safer" });
    usedSet.add(safest);
  }

  for (const candidate of bySafest) {
    if (picked.length >= 3) break;
    if (!usedSet.has(candidate)) {
      picked.push({ item: candidate, role: "other" });
      usedSet.add(candidate);
    }
  }

  const routes: RouteCandidate[] = picked.map(({ item, role }, idx) => {
    let routeStatus: RouteVisualStatus;
    let label: string;
    let recommendationReason: string;
    let advisorySummary: string;

    if (item.isDamaged) {
      routeStatus = "affected_damaged";
      label =
        role === "fastest"
          ? `Rute ${idx + 1}: Tercepat (Terdampak Kerusakan Terkonfirmasi)`
          : `Rute ${idx + 1}: Jalur Terdampak / Hindari`;
      recommendationReason = `Memotong ${item.confirmedDamageCount} penutupan jalan Verified (${item.crossedClosures
        .map((c) => c.roadName)
        .join(", ")}). Ditampilkan sebagai pembanding agar armada tidak melewati jalur terblokir.`;
      advisorySummary = recommendationReason;
    } else if (role === "safer" || (role === "fastest" && item === safest)) {
      routeStatus = "recommended_fastest";
      label =
        role === "fastest"
          ? `Rute ${idx + 1}: Tercepat & Potensi Gangguan Terendah`
          : `Rute ${idx + 1}: Lebih Aman (Direkomendasikan)`;
      recommendationReason =
        item.autoWarningCount > 0
          ? `Bebas kerusakan jalan terkonfirmasi dengan skor potensi risiko terendah (${item.autoWarningCount} warning otomatis bahaya/DEM untuk diwaspadai).`
          : "Bebas kerusakan terkonfirmasi dan memiliki potensi gangguan bahaya serta kemiringan lereng paling rendah.";
      advisorySummary = recommendationReason;
    } else if (role === "fastest") {
      routeStatus = "alternative_clear";
      label = `Rute ${idx + 1}: Tercepat (Ada Warning Otomatis)`;
      recommendationReason = `Waktu tempuh paling singkat (~${item.rt.durationMin} menit), namun melintasi ${item.autoWarningCount} warning otomatis (${item.detectedHazardTypes.join(", ") || "kewaspadaan koridor"}).`;
      advisorySummary = recommendationReason;
    } else {
      routeStatus = "alternative_clear";
      label = `Rute ${idx + 1}: Alternatif Cadangan`;
      recommendationReason = `Jalur cadangan (${item.rt.distanceKm} km, ~${item.rt.durationMin} menit) dengan tingkat potensi dampak ${item.impactLevel} apabila rute utama padat.`;
      advisorySummary = recommendationReason;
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
      autoWarningCount: item.autoWarningCount,
      confirmedDamageCount: item.confirmedDamageCount,
      detectedHazardTypes: item.detectedHazardTypes,
      impactLevel: item.impactLevel,
      recommendationReason,
      terrainProfile: item.terrainProfile,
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
