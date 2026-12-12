import { readCacheAsync, writeCacheAsync } from "../lib/cache/fileCache";
import { haversineDistanceKm } from "../lib/geo/spatial";
import type { RouteHazardWarning, RouteTerrainProfile } from "../types";

const ELEVATION_API_URL = "https://api.open-meteo.com/v1/elevation";
const ELEVATION_TIMEOUT_MS = 4_500;
const MAX_SAMPLE_POINTS = 14;

/**
 * Mengambil sampel titik merata sepanjang geometri rute ([lng, lat][]).
 */
export function sampleRouteCoordinates(
  coords: [number, number][],
  maxSamples = MAX_SAMPLE_POINTS
): [number, number][] {
  if (coords.length <= maxSamples) return coords;
  const out: [number, number][] = [];
  const step = (coords.length - 1) / (maxSamples - 1);
  for (let i = 0; i < maxSamples; i++) {
    const idx = Math.min(coords.length - 1, Math.round(i * step));
    out.push(coords[idx]);
  }
  return out;
}

/**
 * Menghitung profil elevasi dan kemiringan lereng (slope %) dari daftar koordinat dan elevasi (mdpl).
 */
export function computeTerrainProfileFromElevations(
  sampledCoords: [number, number][],
  elevations: number[]
): RouteTerrainProfile {
  if (sampledCoords.length < 2 || elevations.length !== sampledCoords.length) {
    return {
      available: false,
      minElevationM: null,
      maxElevationM: null,
      elevationGainM: null,
      maxSlopePct: null,
      steepSegmentCount: 0,
      verySteepSegmentCount: 0,
      source: "Data DEM tidak tersedia",
      steepPoints: [],
    };
  }

  let minElev = Number.POSITIVE_INFINITY;
  let maxElev = Number.NEGATIVE_INFINITY;
  let elevationGainM = 0;
  let maxSlopePct = 0;
  let steepSegmentCount = 0;
  let verySteepSegmentCount = 0;
  const steepPoints: RouteTerrainProfile["steepPoints"] = [];

  for (let i = 0; i < elevations.length; i++) {
    const e = elevations[i];
    if (e < minElev) minElev = e;
    if (e > maxElev) maxElev = e;

    if (i > 0) {
      const prevE = elevations[i - 1];
      const deltaE = e - prevE;
      if (deltaE > 0) elevationGainM += deltaE;

      const [lng1, lat1] = sampledCoords[i - 1];
      const [lng2, lat2] = sampledCoords[i];
      const horizM = haversineDistanceKm({ lat: lat1, lng: lng1 }, { lat: lat2, lng: lng2 }) * 1000;

      if (horizM >= 40) {
        const slopePct = Number(((Math.abs(deltaE) / horizM) * 100).toFixed(1));
        if (slopePct > maxSlopePct) maxSlopePct = slopePct;

        if (slopePct >= 15) {
          steepSegmentCount += 1;
          const isVerySteep = slopePct >= 25;
          if (isVerySteep) verySteepSegmentCount += 1;

          steepPoints.push({
            lat: Number(((lat1 + lat2) / 2).toFixed(5)),
            lng: Number(((lng1 + lng2) / 2).toFixed(5)),
            elevationM: Math.round((prevE + e) / 2),
            slopePct,
            classification: isVerySteep ? "sangat_curam" : "curam",
          });
        }
      }
    }
  }

  return {
    available: true,
    minElevationM: Number.isFinite(minElev) ? Math.round(minElev) : null,
    maxElevationM: Number.isFinite(maxElev) ? Math.round(maxElev) : null,
    elevationGainM: Math.round(elevationGainM),
    maxSlopePct: Number(maxSlopePct.toFixed(1)),
    steepSegmentCount,
    verySteepSegmentCount,
    source: "Open-Meteo Copernicus DEM (90m)",
    steepPoints: steepPoints.slice(0, 6),
  };
}

/**
 * Mengambil data elevasi DEM (Digital Elevation Model) dari Open-Meteo Elevation API
 * untuk menganalisis kemiringan lereng di sepanjang segmen jalan rute.
 */
export async function analyzeRouteTerrainProfile(
  coords: [number, number][]
): Promise<{ profile: RouteTerrainProfile; terrainWarnings: RouteHazardWarning[] }> {
  const emptyProfile: RouteTerrainProfile = {
    available: false,
    minElevationM: null,
    maxElevationM: null,
    elevationGainM: null,
    maxSlopePct: null,
    steepSegmentCount: 0,
    verySteepSegmentCount: 0,
    source: "Data DEM tidak tersedia",
    steepPoints: [],
  };

  if (coords.length < 2) {
    return { profile: emptyProfile, terrainWarnings: [] };
  }

  const sampled = sampleRouteCoordinates(coords, MAX_SAMPLE_POINTS);
  const first = sampled[0];
  const last = sampled[sampled.length - 1];
  const cacheKey = `dem_${first[1].toFixed(3)}_${first[0].toFixed(3)}_${last[1].toFixed(3)}_${last[0].toFixed(3)}_${sampled.length}`;

  let elevations: number[] | null = null;
  const cached = await readCacheAsync<number[]>(cacheKey);
  if (cached.record && !cached.isExpired && cached.record.value.length === sampled.length) {
    elevations = cached.record.value;
  } else {
    const lats = sampled.map((c) => c[1].toFixed(4)).join(",");
    const lngs = sampled.map((c) => c[0].toFixed(4)).join(",");
    const url = `${ELEVATION_API_URL}?latitude=${lats}&longitude=${lngs}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ELEVATION_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: controller.signal,
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as { elevation?: unknown };
        if (
          Array.isArray(json.elevation) &&
          json.elevation.length === sampled.length &&
          json.elevation.every((v) => typeof v === "number" && Number.isFinite(v))
        ) {
          elevations = json.elevation as number[];
          await writeCacheAsync(cacheKey, elevations, 24 * 3600);
        }
      }
    } catch {
      // Degrade gracefully when Open-Meteo Elevation API is unreachable
    } finally {
      clearTimeout(timer);
    }
  }

  if (!elevations) {
    return { profile: emptyProfile, terrainWarnings: [] };
  }

  const profile = computeTerrainProfileFromElevations(sampled, elevations);
  const terrainWarnings: RouteHazardWarning[] = [];

  if (profile.verySteepSegmentCount > 0 && profile.maxSlopePct !== null) {
    terrainWarnings.push({
      sourceType: "terrain_steep_slope",
      refId: `dem-very-steep-${profile.verySteepSegmentCount}`,
      title: `Warning Otomatis DEM: ${profile.verySteepSegmentCount} segmen lereng sangat curam (maks ${profile.maxSlopePct}%)`,
      distanceKm: 0,
      severity: "warning",
      isAutomaticWarning: true,
      explanation: `Analisis DEM (elevasi ${profile.minElevationM}-${profile.maxElevationM} mdpl) mendeteksi kemiringan tebing/lereng > 25%. Berpotensi tinggi longsor saat gempa, hujan, atau aktivitas vulkanik (potensi dampak, bukan bukti kerusakan aktual).`,
    });
  } else if (profile.steepSegmentCount > 0 && profile.maxSlopePct !== null) {
    terrainWarnings.push({
      sourceType: "terrain_steep_slope",
      refId: `dem-steep-${profile.steepSegmentCount}`,
      title: `Warning Otomatis DEM: ${profile.steepSegmentCount} segmen lereng curam (maks ${profile.maxSlopePct}%)`,
      distanceKm: 0,
      severity: "info",
      isAutomaticWarning: true,
      explanation: `Analisis DEM (elevasi ${profile.minElevationM}-${profile.maxElevationM} mdpl) mendeteksi kemiringan 15-25%. Waspadai potensi longsoran tebing pada koridor ini.`,
    });
  }

  return { profile, terrainWarnings };
}
