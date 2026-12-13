import * as turf from "@turf/turf";
import type {
  BoundingBox,
  Coordinate,
  LandslideVulnerabilityLevel,
  MagmaLocationAwareness,
  NormalizedHazardEvent,
  PublicFacility,
  RoadConditionReport,
  RouteHazardWarning,
} from "../../types";

/** Batas resmi koordinat Indonesia (sesuai dokumentasi Geospatial API MAGMA) */
export const INDONESIA_BOUNDS = {
  minLat: -11.5,
  maxLat: 6.5,
  minLng: 94.5,
  maxLng: 141.5,
} as const;

export function isValidIndonesiaCoordinate(coord: Coordinate): boolean {
  return (
    Number.isFinite(coord.lat) &&
    Number.isFinite(coord.lng) &&
    coord.lat >= INDONESIA_BOUNDS.minLat &&
    coord.lat <= INDONESIA_BOUNDS.maxLat &&
    coord.lng >= INDONESIA_BOUNDS.minLng &&
    coord.lng <= INDONESIA_BOUNDS.maxLng
  );
}

export function isValidStudyBoundingBox(bbox: BoundingBox): boolean {
  const latSpan = bbox.north - bbox.south;
  const lngSpan = bbox.east - bbox.west;
  return (
    isValidIndonesiaCoordinate({ lat: bbox.south, lng: bbox.west }) &&
    isValidIndonesiaCoordinate({ lat: bbox.north, lng: bbox.east }) &&
    latSpan > 0.02 &&
    latSpan <= 2.5 &&
    lngSpan > 0.02 &&
    lngSpan <= 2.5
  );
}

export function haversineDistanceKm(a: Coordinate, b: Coordinate): number {
  const from = turf.point([a.lng, a.lat]);
  const to = turf.point([b.lng, b.lat]);
  return Number(turf.distance(from, to, { units: "kilometers" }).toFixed(2));
}

// ============================================================================
// 1. LOGIKA SPASIAL GUNUNG API & ERUPSI (Radius Kawah + Sektor Arah)
// ============================================================================

const DIRECTION_AZIMUTH_DEG: Array<{ pattern: RegExp; bearing: number; label: string }> = [
  { pattern: /selatan\s*[-–/]\s*barat\s*daya/i, bearing: 202.5, label: "Selatan-Barat Daya" },
  { pattern: /selatan\s*[-–/]\s*tenggara/i, bearing: 157.5, label: "Selatan-Tenggara" },
  { pattern: /utara\s*[-–/]\s*timur\s*laut/i, bearing: 22.5, label: "Utara-Timur Laut" },
  { pattern: /utara\s*[-–/]\s*barat\s*laut/i, bearing: 337.5, label: "Utara-Barat Laut" },
  { pattern: /timur\s*[-–/]\s*tenggara/i, bearing: 112.5, label: "Timur-Tenggara" },
  { pattern: /barat\s*[-–/]\s*barat\s*daya/i, bearing: 247.5, label: "Barat-Barat Daya" },
  { pattern: /barat\s*daya/i, bearing: 225, label: "Barat Daya" },
  { pattern: /barat\s*laut/i, bearing: 315, label: "Barat Laut" },
  { pattern: /timur\s*laut/i, bearing: 45, label: "Timur Laut" },
  { pattern: /tenggara/i, bearing: 135, label: "Tenggara" },
  { pattern: /\butara\b/i, bearing: 0, label: "Utara" },
  { pattern: /\btimur\b/i, bearing: 90, label: "Timur" },
  { pattern: /\bselatan\b/i, bearing: 180, label: "Selatan" },
  { pattern: /\bbarat\b/i, bearing: 270, label: "Barat" },
];

export interface ParsedSectorAdvisory {
  bearingDeg: number;
  spreadDeg: number;
  distanceKm: number;
  directionLabel: string;
}

export interface ParsedRecommendationGeometry {
  coreRadiusKm: number | null;
  sectors: ParsedSectorAdvisory[];
}

function normalizeText(text: unknown): string {
  if (!text) return "";
  if (Array.isArray(text)) return text.map(String).join(" ");
  if (typeof text === "string") return text;
  return "";
}

export function parseRecommendedRadiusKm(text: unknown): number | null {
  const normalized = normalizeText(text);
  if (!normalized) return null;
  const matches = [...normalized.matchAll(/radius\s+(\d+(?:[.,]\d+)?)\s*km/gi)];
  if (matches.length === 0) return null;
  const nums = matches
    .map((m) => Number(m[1].replace(",", ".")))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 50);
  if (nums.length === 0) return null;
  return Math.max(...nums);
}

export function parseMagmaRecommendationGeometry(text: unknown): ParsedRecommendationGeometry {
  const normalized = normalizeText(text);
  const coreRadiusKm = parseRecommendedRadiusKm(normalized);
  const sectors: ParsedSectorAdvisory[] = [];

  if (!normalized) {
    return { coreRadiusKm, sectors };
  }

  const sentences = normalized.split(/[.\n;]+/);
  for (const sentence of sentences) {
    if (!/sektor|arah/i.test(sentence)) continue;
    const distMatch = sentence.match(/(?:sejauh|jarak|hingga)\s+(\d+(?:[.,]\d+)?)\s*km/i);
    if (!distMatch) continue;
    const distanceKm = Number(distMatch[1].replace(",", "."));
    if (!Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > 60) continue;

    for (const dir of DIRECTION_AZIMUTH_DEG) {
      if (dir.pattern.test(sentence)) {
        const alreadyAdded = sectors.some(
          (s) => Math.abs(s.bearingDeg - dir.bearing) < 5 && s.distanceKm === distanceKm
        );
        if (!alreadyAdded) {
          sectors.push({
            bearingDeg: dir.bearing,
            spreadDeg: 35,
            distanceKm,
            directionLabel: dir.label,
          });
        }
        break;
      }
    }
  }

  return { coreRadiusKm, sectors };
}

export function angularDifferenceDeg(bearingA: number, bearingB: number): number {
  const normA = ((bearingA % 360) + 360) % 360;
  const normB = ((bearingB % 360) + 360) % 360;
  const diff = Math.abs(normA - normB);
  return diff > 180 ? 360 - diff : diff;
}

export function buildSectorPolygon(center: Coordinate, sector: ParsedSectorAdvisory) {
  const bearing1 = sector.bearingDeg - sector.spreadDeg;
  const bearing2 = sector.bearingDeg + sector.spreadDeg;
  return turf.sector([center.lng, center.lat], sector.distanceKm, bearing1, bearing2, {
    units: "kilometers",
    steps: 24,
  });
}

// ============================================================================
// 2. LOGIKA SPASIAL GEMPA BUMI & TSUNAMI
// ============================================================================

/**
 * Deteksi deterministik apakah data resmi kejadian gempa MAGMA menyatakan potensi tsunami
 * (tanpa menafsirkan ulang: murni membaca field berpotensi_tsunami resmi PVMBG).
 */
export function detectOfficialTsunamiPotential(rawFlag: unknown): boolean {
  if (rawFlag === true || rawFlag === 1) return true;
  if (rawFlag === false || rawFlag === 0 || rawFlag === null || rawFlag === undefined) {
    return false;
  }
  const s = String(rawFlag).trim().toLowerCase();
  if (!s || s === "false" || s === "0" || s.includes("tidak berpotensi")) return false;
  return s === "true" || s === "ya" || s.includes("berpotensi tsunami");
}

/**
 * Radius proksimitas perhatian indikatif (km) untuk kejadian gempa bumi
 * berdasarkan magnitudo dan kedalaman hiposenter (gempa dangkal <= 70 km berdampak lebih luas di permukaan).
 */
export function estimateEarthquakeProximityKm(
  magnitude: number | null | undefined,
  depthKm: number | null | undefined
): number {
  const mag = magnitude ?? 5.0;
  const shallowFactor = depthKm !== null && depthKm !== undefined && depthKm > 70 ? 0.75 : 1.0;
  if (mag >= 6.5) return Math.round(60 * shallowFactor);
  if (mag >= 5.5) return Math.round(35 * shallowFactor);
  if (mag >= 4.5) return Math.round(20 * shallowFactor);
  return 12;
}

/**
 * Radius kewaspadaan koridor pesisir indikatif (km) ketika kejadian gempa berstatus resmi
 * berpotensi tsunami pada API MAGMA (evakuasi wajib diarahkan menjauhi garis pantai menuju elevasi aman).
 */
export function estimateTsunamiProximityKm(
  magnitude: number | null | undefined,
  hasTsunamiPotential: boolean | null | undefined
): number {
  if (!hasTsunamiPotential) {
    return estimateEarthquakeProximityKm(magnitude, 20);
  }
  const mag = magnitude ?? 6.5;
  if (mag >= 7.5) return 150;
  if (mag >= 6.5) return 95;
  return 65;
}

// ============================================================================
// 3. LOGIKA SPASIAL GERAKAN TANAH / TANAH LONGSOR
// ============================================================================

/**
 * Mengekstrak kelas kerentanan gerakan tanah (tanah longsor) dari teks/field resmi MAGMA:
 * Tinggi, Menengah, Rendah, atau Sangat Rendah.
 */
export function parseLandslideVulnerabilityLevel(
  text: unknown
): LandslideVulnerabilityLevel | null {
  const s = normalizeText(text).toLowerCase();
  if (!s) return null;
  if (s.includes("sangat rendah")) return "sangat_rendah";
  if (/\b(kerentanan\s+tinggi|zona\s+tinggi|menengah\s*[-–]\s*tinggi|^tinggi$)\b/i.test(s) || /\btinggi\b/.test(s)) {
    return "tinggi";
  }
  if (/\b(menengah|sedang)\b/.test(s)) return "menengah";
  if (/\brendah\b/.test(s)) return "rendah";
  return null;
}

/**
 * Radius proksimitas perhatian akses jalan perbukitan terhadap titik tanggapan gerakan tanah (longsor)
 * berdasarkan tingkat kerentanan dan radius yang disebut pada rekomendasi resmi MAGMA.
 */
export function estimateGroundMovementProximityKm(
  level: LandslideVulnerabilityLevel | null | undefined,
  recommendationText?: unknown
): number {
  const explicitRadius = parseRecommendedRadiusKm(recommendationText);
  if (explicitRadius !== null) return Math.max(explicitRadius, 2);

  switch (level) {
    case "tinggi":
      return 6;
    case "menengah":
      return 4;
    case "rendah":
      return 2.5;
    case "sangat_rendah":
      return 1.5;
    default:
      return 4;
  }
}

// ============================================================================
// 4. PROFIL MULTI-BAHAYA KRB RESMI PVMBG (4 BENCANA GEOLOGI: /my-location)
// ============================================================================

export interface KrbMultiHazardSummary {
  activeHazardsCount: number;
  hasVolcanoKrb: boolean;
  hasVolcanoProvisionalAdvisory: boolean;
  hasHighEarthquakeKrb: boolean;
  hasTsunamiKrb: boolean;
  landslideLevel: LandslideVulnerabilityLevel | null;
  operationalNotes: string[];
}

/**
 * Merangkum keempat lapisan bahaya geologi resmi PVMBG pada satu koordinat
 * (Gunung Api, Gempa Bumi, Tsunami, dan Gerakan Tanah/Longsor) untuk mendukung keputusan rute/posko.
 */
export function summarizeKrbLocationAwareness(
  krb: MagmaLocationAwareness
): KrbMultiHazardSummary {
  const notes: string[] = [];
  let count = 0;

  const hasVolcanoKrb = Boolean(krb.volcano);
  if (krb.volcano) {
    count += 1;
    notes.push(
      `Berada di KRB Gunung Api ${krb.volcano.namobj ?? ""} (KRB tingkat ${krb.volcano.indga ?? "-"}).`
    );
  }

  const hasVolcanoProvisionalAdvisory = Boolean(krb.volcano_advisory);
  if (krb.volcano_advisory?.remark) {
    notes.push(`Overlay pemodelan provisi gunung api: ${krb.volcano_advisory.remark}`);
  }

  const landslideLevel = parseLandslideVulnerabilityLevel(krb.ground_movement?.unsur);
  if (landslideLevel === "tinggi" || landslideLevel === "menengah") {
    count += 1;
    notes.push(
      `Zona kerentanan gerakan tanah/longsor ${krb.ground_movement?.unsur}: waspadai potensi tertutupnya akses jalan tebing/lereng saat curah hujan tinggi.`
    );
  }

  const eqClass = krb.earthquake?.kelas ?? "";
  const hasHighEarthquakeKrb = /tinggi|menengah/i.test(eqClass);
  if (hasHighEarthquakeKrb) {
    count += 1;
    notes.push(`Berada pada ${eqClass}. Perhatikan ketahanan struktur jembatan & bangunan rujukan.`);
  }

  const hasTsunamiKrb = Boolean(krb.tsunami);
  if (krb.tsunami) {
    count += 1;
    notes.push(
      `Berada di ${krb.tsunami.unsur ?? "Kawasan Rawan Bencana Tsunami"} (${
        krb.tsunami.wilayah ?? "pesisir"
      }): prioritaskan rute evakuasi menjauhi garis pantai menuju titik elevasi tinggi.`
    );
  }

  return {
    activeHazardsCount: count,
    hasVolcanoKrb,
    hasVolcanoProvisionalAdvisory,
    hasHighEarthquakeKrb,
    hasTsunamiKrb,
    landslideLevel,
    operationalNotes: notes,
  };
}

// ============================================================================
// 5. EVALUASI PROKSIMITAS FASILITAS & RUTE LINTAS 4 BENCANA GEOLOGI
// ============================================================================

export function getHazardThresholdsKm(hazard: NormalizedHazardEvent): {
  highKm: number;
  watchKm: number;
  parsedRec: ParsedRecommendationGeometry;
} {
  const parsedRec = parseMagmaRecommendationGeometry(hazard.officialRecommendation);

  let baseRadiusKm: number;
  if (hazard.category === "tsunami" || hazard.metadata.hasTsunamiPotential) {
    baseRadiusKm = estimateTsunamiProximityKm(hazard.metadata.magnitude, true);
  } else if (hazard.category === "earthquake") {
    baseRadiusKm =
      parsedRec.coreRadiusKm ??
      estimateEarthquakeProximityKm(hazard.metadata.magnitude, hazard.metadata.depthKm);
  } else if (hazard.category === "ground_movement") {
    baseRadiusKm = estimateGroundMovementProximityKm(
      hazard.metadata.landslideLevel ?? parseLandslideVulnerabilityLevel(hazard.metadata.vulnerability),
      hazard.officialRecommendation
    );
  } else {
    baseRadiusKm =
      parsedRec.coreRadiusKm ??
      hazard.metadata.recommendedRadiusKm ??
      ((hazard.officialLevel ?? 1) >= 4 ? 7 : (hazard.officialLevel ?? 1) === 3 ? 5 : 3);
  }

  const highKm = Math.max(baseRadiusKm, 1.5);
  const maxSectorKm =
    parsedRec.sectors.length > 0
      ? Math.max(...parsedRec.sectors.map((s) => s.distanceKm))
      : highKm;
  const watchKm = Math.max(highKm * 2, maxSectorKm + 3);

  return { highKm, watchKm, parsedRec };
}

export function checkHazardProximityDetail(
  target: Coordinate,
  hazard: NormalizedHazardEvent
): {
  distanceKm: number;
  bearingFromHazardDeg: number;
  inCoreRadius: boolean;
  inDirectionalSector: ParsedSectorAdvisory | null;
  highThresholdKm: number;
  watchThresholdKm: number;
} {
  const distanceKm = haversineDistanceKm(hazard.coordinate, target);
  const rawBearing = turf.bearing(
    turf.point([hazard.coordinate.lng, hazard.coordinate.lat]),
    turf.point([target.lng, target.lat])
  );
  const bearingFromHazardDeg = ((rawBearing % 360) + 360) % 360;

  const { highKm, watchKm, parsedRec } = getHazardThresholdsKm(hazard);

  let matchedSector: ParsedSectorAdvisory | null = null;
  for (const sec of parsedRec.sectors) {
    if (
      distanceKm <= sec.distanceKm &&
      angularDifferenceDeg(bearingFromHazardDeg, sec.bearingDeg) <= sec.spreadDeg
    ) {
      matchedSector = sec;
      break;
    }
  }

  return {
    distanceKm,
    bearingFromHazardDeg,
    inCoreRadius: distanceKm <= highKm,
    inDirectionalSector: matchedSector,
    highThresholdKm: highKm,
    watchThresholdKm: watchKm,
  };
}

export function evaluateFacilityExposure(
  facility: PublicFacility,
  hazards: NormalizedHazardEvent[]
): PublicFacility {
  const activeHazards = hazards.filter((h) => {
    if (h.category === "volcano") return (h.officialLevel ?? 1) >= 2;
    return true;
  });

  if (activeHazards.length === 0) {
    return {
      ...facility,
      exposureLevel: "clear",
      nearestHazardKm: null,
      nearestHazardTitle: null,
    };
  }

  const rankScore = (lvl: PublicFacility["exposureLevel"]) =>
    lvl === "high_proximity" ? 3 : lvl === "watch" ? 2 : 1;

  let worstLevel: PublicFacility["exposureLevel"] = "clear";
  let minDist = Number.POSITIVE_INFINITY;
  let nearestTitle: string | null = null;

  for (const h of activeHazards) {
    const detail = checkHazardProximityDetail(facility.coordinate, h);
    const candidateLevel: PublicFacility["exposureLevel"] =
      detail.inCoreRadius || detail.inDirectionalSector !== null
        ? "high_proximity"
        : detail.distanceKm <= detail.watchThresholdKm
          ? "watch"
          : "clear";

    if (
      rankScore(candidateLevel) > rankScore(worstLevel) ||
      (rankScore(candidateLevel) === rankScore(worstLevel) && detail.distanceKm < minDist)
    ) {
      worstLevel = candidateLevel;
      minDist = detail.distanceKm;
      nearestTitle = h.title;
    }
  }

  return {
    ...facility,
    nearestHazardKm: Number.isFinite(minDist) ? minDist : null,
    nearestHazardTitle: nearestTitle,
    exposureLevel: worstLevel,
  };
}

export function isEligibleForRouteAvoidance(
  report: RoadConditionReport,
  nowMs = Date.now()
): boolean {
  if (report.status !== "Verified") return false;
  const exp = Date.parse(report.expiresAt);
  if (!Number.isFinite(exp) || exp <= nowMs) return false;
  if (!isValidIndonesiaCoordinate(report.coordinate)) return false;
  return true;
}

export function buildAvoidMultiPolygon(reports: RoadConditionReport[], nowMs = Date.now()) {
  const verifiedActive = reports.filter((r) => isEligibleForRouteAvoidance(r, nowMs));

  if (verifiedActive.length === 0) {
    return { polygons: null, usedIds: [] as string[] };
  }

  const rings: number[][][][] = [];
  const usedIds: string[] = [];

  for (const rep of verifiedActive) {
    const radiusKm = Math.min(Math.max(rep.affectedRadiusM, 50), 5000) / 1000;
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

function computeRouteBbox(routeCoords: [number, number][]): {
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
} {
  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const [lng, lat] of routeCoords) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return { minLng, maxLng, minLat, maxLat };
}

function isWithinBboxMargin(
  coord: Coordinate,
  bbox: { minLng: number; maxLng: number; minLat: number; maxLat: number },
  marginKm: number
): boolean {
  const marginDeg = marginKm / 110 + 0.05;
  return (
    coord.lng >= bbox.minLng - marginDeg &&
    coord.lng <= bbox.maxLng + marginDeg &&
    coord.lat >= bbox.minLat - marginDeg &&
    coord.lat <= bbox.maxLat + marginDeg
  );
}

function decimateLineCoords(
  coords: [number, number][],
  maxPoints = 300
): [number, number][] {
  if (coords.length <= maxPoints) return coords;
  const out: [number, number][] = [];
  const step = (coords.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i += 1) {
    out.push(coords[Math.min(coords.length - 1, Math.round(i * step))]);
  }
  return out;
}

export function findIntersectingVerifiedClosures(
  routeCoords: [number, number][],
  reports: RoadConditionReport[],
  nowMs = Date.now()
): RoadConditionReport[] {
  if (routeCoords.length < 2) return [];
  const bbox = computeRouteBbox(routeCoords);
  const line = turf.lineString(decimateLineCoords(routeCoords, 400));
  const hits: RoadConditionReport[] = [];

  for (const rep of reports) {
    if (!isEligibleForRouteAvoidance(rep, nowMs)) continue;
    const thresholdKm = Math.max(rep.affectedRadiusM / 1000, 0.25);
    if (!isWithinBboxMargin(rep.coordinate, bbox, thresholdKm + 1)) continue;

    const pt = turf.point([rep.coordinate.lng, rep.coordinate.lat]);
    const distKm = turf.pointToLineDistance(pt, line, { units: "kilometers" });
    if (distKm <= thresholdKm) {
      hits.push(rep);
    }
  }

  return hits;
}

export function computeDetourWaypoints(
  origin: Coordinate,
  destination: Coordinate,
  closure: RoadConditionReport,
  offsetKm = 3.2
): [Coordinate, Coordinate] {
  const start = turf.point([origin.lng, origin.lat]);
  const end = turf.point([destination.lng, destination.lat]);
  const center = turf.point([closure.coordinate.lng, closure.coordinate.lat]);

  const safeOffsetKm = Math.max(
    offsetKm,
    (closure.affectedRadiusM / 1000) * 2.5,
    Number((Math.max(closure.affectedRadiusM, 50) / 1000 + 1.5).toFixed(2))
  );
  const bearing = turf.bearing(start, end);
  const leftPt = turf.destination(center, safeOffsetKm, bearing - 90, { units: "kilometers" });
  const rightPt = turf.destination(center, safeOffsetKm, bearing + 90, { units: "kilometers" });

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

export function analyzeRouteWarnings(
  routeCoords: [number, number][],
  hazards: NormalizedHazardEvent[],
  reports: RoadConditionReport[],
  nowMs = Date.now()
): RouteHazardWarning[] {
  if (routeCoords.length < 2) return [];

  const bbox = computeRouteBbox(routeCoords);
  const line = turf.lineString(decimateLineCoords(routeCoords, 300));
  const warnings: RouteHazardWarning[] = [];

  for (const h of hazards) {
    if (h.category === "volcano" && (h.officialLevel ?? 1) < 2) continue;
    const { highKm, watchKm, parsedRec } = getHazardThresholdsKm(h);
    const maxSectorKm = parsedRec.sectors.reduce((m, s) => Math.max(m, s.distanceKm), 0);
    const maxRelevantKm = Math.max(watchKm, maxSectorKm);
    if (!isWithinBboxMargin(h.coordinate, bbox, maxRelevantKm + 2)) continue;

    const pt = turf.point([h.coordinate.lng, h.coordinate.lat]);
    const distKm = Number(turf.pointToLineDistance(pt, line, { units: "kilometers" }).toFixed(2));

    let intersectsSector: ParsedSectorAdvisory | null = null;
    for (const sec of parsedRec.sectors) {
      if (distKm > sec.distanceKm + 2) continue;
      const secPoly = buildSectorPolygon(h.coordinate, sec);
      if (turf.booleanIntersects(line, secPoly)) {
        intersectsSector = sec;
        break;
      }
    }

    if (distKm <= watchKm || intersectsSector) {
      const isCritical = distKm <= highKm || intersectsSector !== null;
      let explanation: string;

      if (h.category === "tsunami" || h.metadata.hasTsunamiPotential) {
        explanation = `PERINGATAN POTENSI TSUNAMI (~${distKm} km): Kejadian resmi MAGMA mencatat potensi tsunami. Hindari ruas jalan rendah di sepanjang garis pantai dan arahkan evakuasi ke zona elevasi tinggi.`;
      } else if (h.category === "ground_movement") {
        explanation = `PROKSIMITAS GERAKAN TANAH / LONGSOR (~${distKm} km): Dekat lokasi tanggapan longsor (${h.region}). Waspadai potensi penyempitan/tertutupnya badan jalan lereng, namun kedekatan geografis bukan bukti jalan terputus.`;
      } else if (h.category === "earthquake") {
        explanation = `PROKSIMITAS GEMPA BUMI (~${distKm} km dari episenter ${h.officialStatus}): Perhatikan kondisi struktur jembatan/overpass pada koridor rute. Kedekatan geografis bukan bukti kerusakan jalan.`;
      } else if (intersectsSector) {
        explanation = `Rute beririsan dengan koridor sektor rekomendasi ${intersectsSector.directionLabel} (${intersectsSector.distanceKm} km) dari ${h.title}. Kedekatan spasial merupakan indikasi paparan, bukan bukti kerusakan jalan.`;
      } else {
        explanation = `Rute melintas ~${distKm} km dari lokasi ${h.title}. Kedekatan geografis merupakan potensi paparan, bukan bukti kerusakan jalan.`;
      }

      warnings.push({
        sourceType: "magma_proximity",
        refId: h.id,
        title: `${h.title} (${h.officialStatus})`,
        distanceKm: distKm,
        severity: isCritical ? "critical" : "warning",
        explanation,
      });
    }
  }

  for (const rep of reports) {
    if (rep.status === "Rejected" || rep.status === "Expired") continue;
    if (Date.parse(rep.expiresAt) <= nowMs) continue;
    if (!isWithinBboxMargin(rep.coordinate, bbox, 2.0)) continue;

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
