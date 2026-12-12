import { haversineDistanceKm } from "../lib/geo/spatial";
import type { RouteElevationProfile, RouteHazardWarning } from "../types";

const ELEVATION_API_URL = "https://api.open-meteo.com/v1/elevation";
const ELEVATION_TIMEOUT_MS = 3_000;
const STEEP_SLOPE_THRESHOLD_PCT = 8;

export function sampleRouteCoordinates(
  coords: [number, number][],
  maxSamples = 14
): [number, number][] {
  if (coords.length <= maxSamples) return coords;
  const sampled: [number, number][] = [];
  const step = (coords.length - 1) / (maxSamples - 1);
  for (let i = 0; i < maxSamples; i += 1) {
    const idx = Math.min(coords.length - 1, Math.round(i * step));
    sampled.push(coords[idx]);
  }
  return sampled;
}

export function analyzeElevationSamples(
  sampledCoords: [number, number][],
  elevationsM: number[],
  source = "Open-Meteo Elevation (Copernicus DEM 90m)"
): RouteElevationProfile | null {
  if (
    sampledCoords.length < 2 ||
    elevationsM.length !== sampledCoords.length ||
    elevationsM.some((v) => !Number.isFinite(v))
  ) {
    return null;
  }

  let minElev = elevationsM[0];
  let maxElev = elevationsM[0];
  let maxSlopePct = 0;
  let steepSegmentCount = 0;

  for (let i = 0; i < elevationsM.length; i += 1) {
    if (elevationsM[i] < minElev) minElev = elevationsM[i];
    if (elevationsM[i] > maxElev) maxElev = elevationsM[i];

    if (i > 0) {
      const distKm = haversineDistanceKm(
        { lat: sampledCoords[i - 1][1], lng: sampledCoords[i - 1][0] },
        { lat: sampledCoords[i][1], lng: sampledCoords[i][0] }
      );
      const distM = distKm * 1000;
      if (distM >= 50) {
        const slopePct = (Math.abs(elevationsM[i] - elevationsM[i - 1]) / distM) * 100;
        if (slopePct > maxSlopePct) maxSlopePct = slopePct;
        if (slopePct >= STEEP_SLOPE_THRESHOLD_PCT) steepSegmentCount += 1;
      }
    }
  }

  return {
    minElevationM: Math.round(minElev),
    maxElevationM: Math.round(maxElev),
    maxSlopePercent: Number(maxSlopePct.toFixed(1)),
    steepSegmentCount,
    sampledPoints: sampledCoords.length,
    source,
  };
}

export function buildTerrainSlopeWarning(
  profile: RouteElevationProfile | null
): RouteHazardWarning | null {
  if (!profile) return null;
  if (profile.steepSegmentCount === 0 && profile.maxSlopePercent < STEEP_SLOPE_THRESHOLD_PCT) {
    return null;
  }

  return {
    sourceType: "terrain_slope",
    refId: `dem-slope-${profile.maxSlopePercent}`,
    title: `Warning Otomatis Lereng / Elevasi (${profile.steepSegmentCount} segmen curam, maks ${profile.maxSlopePercent}%)`,
    distanceKm: 0,
    severity: "warning",
    explanation: `Profil DEM (${profile.source}) mencatat elevasi ${profile.minElevationM}–${profile.maxElevationM} mdpl dengan ${profile.steepSegmentCount} segmen berkemiringan >= ${STEEP_SLOPE_THRESHOLD_PCT}%. Koridor dekat lereng/tebing berpotensi rawan longsor saat hujan lebat atau guncangan; ini peringatan awal geografis, bukan bukti kerusakan jalan aktual.`,
  };
}

export async function fetchRouteElevationProfile(
  coords: [number, number][]
): Promise<RouteElevationProfile | null> {
  const sampled = sampleRouteCoordinates(coords, 14);
  if (sampled.length < 2) return null;

  const lats = sampled.map((c) => c[1].toFixed(5)).join(",");
  const lngs = sampled.map((c) => c[0].toFixed(5)).join(",");
  const url = `${ELEVATION_API_URL}?latitude=${lats}&longitude=${lngs}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ELEVATION_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { elevation?: number[] };
    if (!Array.isArray(json.elevation)) return null;
    return analyzeElevationSamples(sampled, json.elevation);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
