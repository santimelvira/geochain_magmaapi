import * as turf from "@turf/turf";
import type {
  Coordinate,
  NormalizedHazardEvent,
  PublicFacility,
  RoadConditionReport,
  RouteHazardWarning,
} from "../../types";

export function haversineDistanceKm(a: Coordinate, b: Coordinate): number {
  const from = turf.point([a.lng, a.lat]);
  const to = turf.point([b.lng, b.lat]);
  return Number(turf.distance(from, to, { units: "kilometers" }).toFixed(2));
}

/**
 * Mengevaluasi proksimitas fasilitas publik terhadap kejadian geologi aktif MAGMA.
 * Hasilnya adalah indikasi paparan proksimitas (BUKAN status resmi kerusakan).
 */
export function evaluateFacilityExposure(
  facility: PublicFacility,
  hazards: NormalizedHazardEvent[]
): PublicFacility {
  const activeHazards = hazards.filter((h) => {
    if (h.category === "volcano") return (h.officialLevel ?? 1) >= 2;
    return true;
  });

  if (activeHazards.length === 0) {
    return { ...facility, exposureLevel: "clear", nearestHazardKm: null, nearestHazardTitle: null };
  }

  let minDist = Number.POSITIVE_INFINITY;
  let nearest: NormalizedHazardEvent | null = null;

  for (const h of activeHazards) {
    const d = haversineDistanceKm(facility.coordinate, h.coordinate);
    if (d < minDist) {
      minDist = d;
      nearest = h;
    }
  }

  if (!nearest) {
    return { ...facility, exposureLevel: "unknown" };
  }

  const thresholdHighKm = nearest.metadata.recommendedRadiusKm
    ? Math.max(nearest.metadata.recommendedRadiusKm, 5)
    : nearest.category === "earthquake"
      ? 25
      : nearest.category === "ground_movement"
        ? 4
        : 10;

  const thresholdWatchKm = thresholdHighKm * 2;

  const exposureLevel: PublicFacility["exposureLevel"] =
    minDist <= thresholdHighKm
      ? "high_proximity"
      : minDist <= thresholdWatchKm
        ? "watch"
        : "clear";

  return {
    ...facility,
    nearestHazardKm: minDist,
    nearestHazardTitle: nearest.title,
    exposureLevel,
  };
}

/**
 * Mengubah HANYA laporan penutupan jalan berstatus "Verified" dan belum kedaluwarsa
 * menjadi GeoJSON MultiPolygon untuk avoid_polygons pada OpenRouteService.
 */
export function buildAvoidMultiPolygon(reports: RoadConditionReport[]) {
  const now = Date.now();
  const verifiedActive = reports.filter(
    (r) => r.status === "Verified" && new Date(r.expiresAt).getTime() > now
  );

  if (verifiedActive.length === 0) {
    return { polygons: null, usedIds: [] as string[] };
  }

  const rings: number[][][][] = [];
  const usedIds: string[] = [];

  for (const rep of verifiedActive) {
    const radiusKm = Math.max(rep.affectedRadiusM, 50) / 1000;
    const circle = turf.circle([rep.coordinate.lng, rep.coordinate.lat], radiusKm, {
      steps: 16,
      units: "kilometers",
    });
    rings.push(circle.geometry.coordinates);
    usedIds.push(rep.id);
  }

  return {
    polygons: {
      type: "MultiPolygon" as const,
      coordinates: rings,
    },
    usedIds,
  };
}

/**
 * Memeriksa apakah sebuah geometri rute memotong / terlalu dekat dengan
 * penutupan atau kerusakan jalan berstatus "Verified".
 */
export function findIntersectingVerifiedClosures(
  routeCoords: [number, number][],
  reports: RoadConditionReport[]
): RoadConditionReport[] {
  if (routeCoords.length < 2) return [];
  const line = turf.lineString(routeCoords);
  const now = Date.now();
  const hits: RoadConditionReport[] = [];

  for (const rep of reports) {
    if (rep.status !== "Verified") continue;
    if (new Date(rep.expiresAt).getTime() <= now) continue;

    const pt = turf.point([rep.coordinate.lng, rep.coordinate.lat]);
    const distKm = turf.pointToLineDistance(pt, line, { units: "kilometers" });
    const thresholdKm = Math.max(rep.affectedRadiusM / 1000, 0.25);
    if (distKm <= thresholdKm) {
      hits.push(rep);
    }
  }

  return hits;
}

/**
 * Menghasilkan kandidat titik putar (detour waypoint) tegak lurus dari titik jalan rusak
 * untuk mencari rute pengalihan pada layanan routing yang tidak mendukung avoid_polygons (seperti OSRM).
 */
export function computeDetourWaypoints(
  origin: Coordinate,
  destination: Coordinate,
  closure: RoadConditionReport,
  offsetKm = 3.2
): [Coordinate, Coordinate] {
  const start = turf.point([origin.lng, origin.lat]);
  const end = turf.point([destination.lng, destination.lat]);
  const center = turf.point([closure.coordinate.lng, closure.coordinate.lat]);

  const effectiveOffsetKm = Math.max(
    offsetKm,
    Number((Math.max(closure.affectedRadiusM, 50) / 1000 + 1.5).toFixed(2))
  );
  const bearing = turf.bearing(start, end);
  const leftPt = turf.destination(center, effectiveOffsetKm, bearing - 90, { units: "kilometers" });
  const rightPt = turf.destination(center, effectiveOffsetKm, bearing + 90, { units: "kilometers" });

  return [
    {
      lat: Number(leftPt.geometry.coordinates[1].toFixed(5)),
      lng: Number(leftPt.geometry.coordinates[0].toFixed(5)),
    },
    {
      lat: Number(rightPt.geometry.coordinates[1].toFixed(5)),
      lng: Number(rightPt.geometry.coordinates[0].toFixed(5)),
    },
  ];
}

/**
 * Menganalisis peringatan sepanjang geometri rute terhadap kejadian MAGMA dan laporan jalan.
 * Laporan belum terverifikasi hanya ditampilkan sebagai peringatan, tidak memicu blokir otomatis.
 */
export function analyzeRouteWarnings(
  routeCoords: [number, number][],
  hazards: NormalizedHazardEvent[],
  reports: RoadConditionReport[]
): RouteHazardWarning[] {
  if (routeCoords.length < 2) return [];

  const line = turf.lineString(routeCoords);
  const warnings: RouteHazardWarning[] = [];
  const now = Date.now();

  for (const h of hazards) {
    if (h.category === "volcano" && (h.officialLevel ?? 1) < 2) continue;
    const pt = turf.point([h.coordinate.lng, h.coordinate.lat]);
    const distKm = Number(turf.pointToLineDistance(pt, line, { units: "kilometers" }).toFixed(2));
    const watchKm = h.metadata.recommendedRadiusKm
      ? h.metadata.recommendedRadiusKm + 5
      : h.category === "earthquake"
        ? 30
        : 12;

    if (distKm <= watchKm) {
      warnings.push({
        sourceType: "magma_proximity",
        refId: h.id,
        title: `${h.title} (${h.officialStatus})`,
        distanceKm: distKm,
        severity: distKm <= (h.metadata.recommendedRadiusKm ?? 5) ? "critical" : "warning",
        explanation: `Rute melintas ~${distKm} km dari lokasi ${h.title}. Kedekatan geografis merupakan potensi paparan, bukan bukti kerusakan jalan.`,
      });
    }
  }

  for (const rep of reports) {
    if (rep.status === "Rejected" || rep.status === "Expired") continue;
    if (new Date(rep.expiresAt).getTime() <= now) continue;

    const pt = turf.point([rep.coordinate.lng, rep.coordinate.lat]);
    const distKm = Number(turf.pointToLineDistance(pt, line, { units: "kilometers" }).toFixed(2));
    const blockRadiusKm = Math.max(rep.affectedRadiusM / 1000, 0.25);

    if (distKm <= 1.5) {
      const isVerified = rep.status === "Verified";
      const directlyBlocked = isVerified && distKm <= blockRadiusKm;
      warnings.push({
        sourceType: isVerified ? "verified_closure" : "unverified_report",
        refId: rep.id,
        title: `${rep.roadName} [${rep.status}]`,
        distanceKm: distKm,
        severity: directlyBlocked ? "critical" : "warning",
        explanation: directlyBlocked
          ? `JALAN RUSAK / TERTUTUP TERVERIFIKASI: Rute ini memotong zona hambatan (${rep.description}) pada jarak ~${distKm} km.`
          : isVerified
            ? `Berada ~${distKm} km di luar titik penutupan jalan terverifikasi (${rep.roadName}).`
            : `Peringatan: terdapat laporan kondisi jalan berstatus "${rep.status}" (belum terverifikasi). Verifikasi lapangan diperlukan.`,
      });
    }
  }

  return warnings.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
}

export function parseRecommendedRadiusKm(text: unknown): number | null {
  if (!text) return null;
  const normalized = Array.isArray(text)
    ? text.map(String).join(" ")
    : typeof text === "string"
      ? text
      : "";
  if (!normalized) return null;
  const matches = [...normalized.matchAll(/radius\s+(\d+(?:[.,]\d+)?)\s*km/gi)];
  if (matches.length === 0) return null;
  const nums = matches
    .map((m) => Number(m[1].replace(",", ".")))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 50);
  if (nums.length === 0) return null;
  return Math.max(...nums);
}
