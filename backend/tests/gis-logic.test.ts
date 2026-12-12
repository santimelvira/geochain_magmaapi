import assert from "node:assert/strict";
import test from "node:test";
import { STUDY_AREA_PRESETS } from "../src/constants/attribution";
import { computeTerrainProfileFromElevations } from "../src/services/elevationService";
import { deduplicateFacilities } from "../src/services/osmService";
import {
  buildFacilitiesGeoJson,
  buildHazardsGeoJson,
  buildRoadReportsGeoJson,
} from "../src/lib/geo/geojson";
import {
  analyzeRouteWarnings,
  angularDifferenceDeg,
  buildAvoidMultiPolygon,
  computeDetourWaypoints,
  detectOfficialTsunamiPotential,
  estimateEarthquakeProximityKm,
  estimateGroundMovementProximityKm,
  estimateTsunamiProximityKm,
  evaluateFacilityExposure,
  findIntersectingVerifiedClosures,
  haversineDistanceKm,
  isEligibleForRouteAvoidance,
  isValidIndonesiaCoordinate,
  isValidStudyBoundingBox,
  parseLandslideVulnerabilityLevel,
  parseMagmaRecommendationGeometry,
  summarizeKrbLocationAwareness,
} from "../src/lib/geo/spatial";
import {
  findNearbyActiveReports,
  validateVerificationTransition,
} from "../src/lib/geo/verificationRules";
import type {
  NormalizedHazardEvent,
  PublicFacility,
  RoadConditionReport,
} from "../src/types";

const FIXED_NOW = Date.parse("2026-12-11T04:00:00Z");
const IN_12H = new Date(FIXED_NOW + 12 * 3600 * 1000).toISOString();
const PAST_1H = new Date(FIXED_NOW - 1 * 3600 * 1000).toISOString();

function makeReport(overrides: Partial<RoadConditionReport>): RoadConditionReport {
  return {
    id: "rep-test-1",
    roadName: "Jl. Uji Koridor",
    category: "road_closed",
    severity: "high",
    coordinate: { lat: -7.6592, lng: 110.3725 },
    affectedRadiusM: 350,
    description: "Badan jalan tertutup material uji skenario.",
    reportedBy: {
      id: "usr-officer-01",
      name: "Petugas Uji",
      agency: "BPBD",
    },
    reportedAt: new Date(FIXED_NOW - 1800 * 1000).toISOString(),
    expiresAt: IN_12H,
    status: "Pending",
    auditTrail: [],
    ...overrides,
  };
}

test("1. Seluruh preset area studi berada dalam koordinat Indonesia & bounding box valid", () => {
  assert.ok(STUDY_AREA_PRESETS.length >= 4);
  for (const preset of STUDY_AREA_PRESETS) {
    assert.equal(isValidIndonesiaCoordinate(preset.center), true, `Center invalid: ${preset.id}`);
    assert.equal(
      isValidIndonesiaCoordinate(preset.defaultOrigin.coordinate),
      true,
      `Origin invalid: ${preset.id}`
    );
    assert.equal(
      isValidIndonesiaCoordinate(preset.defaultDestination.coordinate),
      true,
      `Destination invalid: ${preset.id}`
    );
    assert.equal(isValidStudyBoundingBox(preset.bbox), true, `BBox invalid: ${preset.id}`);
  }
  assert.equal(isValidIndonesiaCoordinate({ lat: 35.68, lng: 139.76 }), false);
});

test("2. Perhitungan jarak Haversine & selisih sudut azimuth kompas akurat", () => {
  const d = haversineDistanceKm(
    { lat: -7.6647, lng: 110.4184 },
    { lat: -7.6869, lng: 110.3418 }
  );
  assert.ok(d > 8 && d < 9.5, `Expected ~8.8 km, got ${d}`);
  assert.equal(angularDifferenceDeg(350, 10), 20);
  assert.equal(angularDifferenceDeg(135, 225), 90);
});

test("3. Ekstraksi radius inti & sektor arah dari teks rekomendasi resmi MAGMA (kasus Semeru)", () => {
  const semeruRec =
    "1. Tidak melakukan aktivitas apapun di sektor tenggara di sepanjang Besuk Kobokan, sejauh 13 km dari puncak (pusat erupsi).\n" +
    "2. Tidak beraktivitas dalam radius 5 Km dari kawah/puncak Gunung Api Semeru.";

  const parsed = parseMagmaRecommendationGeometry(semeruRec);
  assert.equal(parsed.coreRadiusKm, 5);
  assert.equal(parsed.sectors.length, 1);
  assert.equal(parsed.sectors[0].directionLabel, "Tenggara");
  assert.equal(parsed.sectors[0].bearingDeg, 135);
  assert.equal(parsed.sectors[0].distanceKm, 13);
});

test("4. Evaluasi proksimitas fasilitas membedakan arah sektor erupsi vs arah berlawanan", () => {
  const semeruHazard: NormalizedHazardEvent = {
    id: "ven-semeru",
    category: "eruption",
    title: "Letusan G. Semeru",
    region: "Lumajang, Jawa Timur",
    coordinate: { lat: -8.108, lng: 112.92 },
    officialStatus: "Level III (Siaga)",
    officialLevel: 3,
    publishedAt: "2026-12-11T01:00:00Z",
    summary: "Letusan tercatat.",
    officialRecommendation:
      "Tidak melakukan aktivitas apapun di sektor tenggara sejauh 13 km dari puncak. Tidak beraktivitas dalam radius 5 Km dari kawah.",
    sourceUrl: null,
    metadata: { volcanoCode: "SMR", recommendedRadiusKm: 5 },
  };

  // ~10.8 km ke arah Tenggara (searah sektor 13 km -> high_proximity)
  const facilityInSector: PublicFacility = {
    id: "fac-se",
    name: "Pos Kesehatan Tenggara",
    category: "clinic",
    coordinate: { lat: -8.177, lng: 112.99 },
    source: "Data Sampel Area Studi",
    exposureLevel: "unknown",
  };

  // ~10.8 km ke arah Barat Laut (di luar radius 5 km & berlawanan sektor -> watch, bukan high_proximity)
  const facilityOpposite: PublicFacility = {
    id: "fac-nw",
    name: "Pos Kesehatan Barat Laut",
    category: "clinic",
    coordinate: { lat: -8.039, lng: 112.85 },
    source: "Data Sampel Area Studi",
    exposureLevel: "unknown",
  };

  const evalInSector = evaluateFacilityExposure(facilityInSector, [semeruHazard]);
  const evalOpposite = evaluateFacilityExposure(facilityOpposite, [semeruHazard]);

  assert.equal(evalInSector.exposureLevel, "high_proximity");
  assert.equal(evalOpposite.exposureLevel, "watch");
});

test("5. Radius proksimitas gempa dangkal lebih besar daripada gempa dalam pada magnitudo sama", () => {
  const shallow = estimateEarthquakeProximityKm(5.8, 12);
  const deep = estimateEarthquakeProximityKm(5.8, 140);
  assert.ok(shallow > deep);
});

test("6. State machine verifikasi mengizinkan alur sah & menolak lompatan ilegal / laporan kedaluwarsa", () => {
  // Pending -> Needs Confirmation -> Verified -> Expired (SAH)
  assert.equal(
    validateVerificationTransition("Pending", "Needs Confirmation", IN_12H, FIXED_NOW).allowed,
    true
  );
  assert.equal(
    validateVerificationTransition("Needs Confirmation", "Verified", IN_12H, FIXED_NOW).allowed,
    true
  );
  assert.equal(
    validateVerificationTransition("Verified", "Expired", IN_12H, FIXED_NOW).allowed,
    true
  );

  // Rejected -> Verified langsung (DITOLAK; harus lewat Needs Confirmation dulu)
  assert.equal(
    validateVerificationTransition("Rejected", "Verified", IN_12H, FIXED_NOW).allowed,
    false
  );
  assert.equal(
    validateVerificationTransition("Rejected", "Needs Confirmation", IN_12H, FIXED_NOW).allowed,
    true
  );

  // Expired -> Verified (DITOLAK; status terminal)
  assert.equal(
    validateVerificationTransition("Expired", "Verified", IN_12H, FIXED_NOW).allowed,
    false
  );

  // Laporan yang sudah lewat waktu expiresAt tidak boleh di-Verify
  assert.equal(
    validateVerificationTransition("Pending", "Verified", PAST_1H, FIXED_NOW).allowed,
    false
  );
});

test("7. Deteksi duplikasi/penguatan laporan aktif dalam radius <= 250 m", () => {
  const existing = [
    makeReport({
      id: "rep-a",
      coordinate: { lat: -7.6592, lng: 110.3725 },
      status: "Pending",
    }),
    makeReport({
      id: "rep-rejected",
      coordinate: { lat: -7.6593, lng: 110.3726 },
      status: "Rejected",
    }),
  ];

  const matches = findNearbyActiveReports(
    { lat: -7.6595, lng: 110.3727 }, // ~40 meter dari rep-a
    "road_closed",
    existing,
    { radiusKm: 0.25, windowHours: 6, nowMs: FIXED_NOW }
  );

  assert.equal(matches.length, 1);
  assert.equal(matches[0].report.id, "rep-a");
});

test("8. Hanya laporan Verified & belum kedaluwarsa yang masuk ke avoid_polygons", () => {
  const reports: RoadConditionReport[] = [
    makeReport({ id: "r-pending", status: "Pending" }),
    makeReport({ id: "r-review", status: "Needs Confirmation" }),
    makeReport({ id: "r-rejected", status: "Rejected" }),
    makeReport({ id: "r-verified-expired", status: "Verified", expiresAt: PAST_1H }),
    makeReport({ id: "r-verified-active", status: "Verified", expiresAt: IN_12H }),
  ];

  assert.equal(isEligibleForRouteAvoidance(reports[0], FIXED_NOW), false);
  assert.equal(isEligibleForRouteAvoidance(reports[3], FIXED_NOW), false);
  assert.equal(isEligibleForRouteAvoidance(reports[4], FIXED_NOW), true);

  const avoid = buildAvoidMultiPolygon(reports, FIXED_NOW);
  assert.deepEqual(avoid.usedIds, ["r-verified-active"]);
  assert.equal(avoid.polygons?.type, "MultiPolygon");
  assert.equal(avoid.polygons?.coordinates.length, 1);
});

test("9. Deteksi jalur rusak hanya dipicu oleh Verified, sedangkan Pending menjadi peringatan", () => {
  const routeLine: [number, number][] = [
    [110.4184, -7.6647],
    [110.3725, -7.6592],
    [110.3418, -7.6869],
  ];

  const pendingOnly = [makeReport({ id: "rep-p", status: "Pending" })];
  const verifiedOnly = [makeReport({ id: "rep-v", status: "Verified" })];

  // Rute dengan laporan Pending TIDAK dianggap memotong jalan rusak terkonfirmasi
  assert.equal(findIntersectingVerifiedClosures(routeLine, pendingOnly, FIXED_NOW).length, 0);
  const pendingWarnings = analyzeRouteWarnings(routeLine, [], pendingOnly, FIXED_NOW);
  assert.equal(pendingWarnings.length, 1);
  assert.equal(pendingWarnings[0].sourceType, "unverified_report");
  assert.equal(pendingWarnings[0].severity, "warning");

  // Rute dengan laporan Verified terdeteksi sebagai jalur rusak & menghasilkan titik detour valid
  const hits = findIntersectingVerifiedClosures(routeLine, verifiedOnly, FIXED_NOW);
  assert.equal(hits.length, 1);
  const [leftWp, rightWp] = computeDetourWaypoints(
    { lat: -7.6647, lng: 110.4184 },
    { lat: -7.6869, lng: 110.3418 },
    hits[0]
  );
  assert.equal(isValidIndonesiaCoordinate(leftWp), true);
  assert.equal(isValidIndonesiaCoordinate(rightWp), true);
});

test("10. Konversi GeoJSON menghasilkan FeatureCollection RFC 7946 dengan urutan [lng, lat]", () => {
  const hazard: NormalizedHazardEvent = {
    id: "volcano-MER",
    category: "volcano",
    title: "Gunung Merapi",
    region: "Sleman, DIY",
    coordinate: { lat: -7.542, lng: 110.446 },
    officialStatus: "Level III (Siaga)",
    officialLevel: 3,
    publishedAt: "2026-12-11",
    summary: "Status resmi Siaga.",
    officialRecommendation: "Potensi bahaya di sektor selatan-barat daya sejauh 7 km.",
    sourceUrl: null,
    metadata: { volcanoCode: "MER", recommendedRadiusKm: 5 },
  };

  const hazardFc = buildHazardsGeoJson([hazard]);
  assert.equal(hazardFc.type, "FeatureCollection");
  // 1 titik gunung + 1 poligon sektor indikatif selatan-barat daya
  assert.equal(hazardFc.features.length, 2);
  const pointGeom = hazardFc.features[0].geometry as { type: string; coordinates: number[] };
  assert.deepEqual(pointGeom.coordinates, [110.446, -7.542]);

  const facFc = buildFacilitiesGeoJson([
    {
      id: "f-1",
      name: "RSUD Sleman",
      category: "hospital",
      coordinate: { lat: -7.6869, lng: 110.3418 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "clear",
    },
  ]);
  assert.equal(facFc.features.length, 1);

  const repFc = buildRoadReportsGeoJson(
    [
      makeReport({ id: "rv", status: "Verified" }),
      makeReport({ id: "rp", status: "Pending" }),
    ],
    FIXED_NOW
  );
  // 2 titik laporan + 1 poligon penutupan khusus untuk Verified
  assert.equal(repFc.features.length, 3);
});

test("11. Deteksi potensi tsunami resmi MAGMA & eskalasi radius kewaspadaan pesisir", () => {
  assert.equal(detectOfficialTsunamiPotential(true), true);
  assert.equal(detectOfficialTsunamiPotential("Berpotensi Tsunami"), true);
  assert.equal(detectOfficialTsunamiPotential(false), false);
  assert.equal(detectOfficialTsunamiPotential("Tidak berpotensi tsunami"), false);

  const normalEqRadius = estimateTsunamiProximityKm(6.8, false);
  const tsunamiEqRadius = estimateTsunamiProximityKm(6.8, true);
  assert.ok(tsunamiEqRadius > normalEqRadius);

  const tsunamiEvent: NormalizedHazardEvent = {
    id: "eq-tsunami-1",
    category: "tsunami",
    title: "Gempa Bumi Pesisir Barat Sumatera",
    region: "Pesisir Padang",
    coordinate: { lat: -1.1, lng: 100.15 },
    officialStatus: "Magnitudo M 7.1 · Berpotensi Tsunami",
    officialLevel: null,
    publishedAt: "2026-12-11T03:00:00Z",
    summary: "Gempa laut dangkal berpotensi tsunami.",
    officialRecommendation: "Jauhi pantai menuju tempat tinggi.",
    sourceUrl: null,
    metadata: { magnitude: 7.1, depthKm: 18, hasTsunamiPotential: true },
  };

  const coastalRoute: [number, number][] = [
    [100.3543, -0.9471],
    [100.3982, -0.8977],
  ];
  const warnings = analyzeRouteWarnings(coastalRoute, [tsunamiEvent], [], FIXED_NOW);
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].severity, "critical");
  assert.match(warnings[0].explanation, /TSUNAMI/i);
});

test("12. Klasifikasi kerentanan gerakan tanah (tanah longsor) & radius proksimitas lereng", () => {
  assert.equal(
    parseLandslideVulnerabilityLevel("Zona kerentanan tinggi untuk terkena gerakan tanah"),
    "tinggi"
  );
  assert.equal(
    parseLandslideVulnerabilityLevel("Daerah kerentanan menengah terhadap longsor"),
    "menengah"
  );
  assert.equal(
    parseLandslideVulnerabilityLevel("Tingkat kerentanan sangat rendah"),
    "sangat_rendah"
  );

  const highKm = estimateGroundMovementProximityKm("tinggi");
  const medKm = estimateGroundMovementProximityKm("menengah");
  const lowKm = estimateGroundMovementProximityKm("rendah");
  assert.ok(highKm > medKm && medKm > lowKm);
});

test("13. Profil KRB multi-bahaya merangkum ke-4 bencana geologi (Gunung Api, Gempa, Tsunami, Longsor)", () => {
  const summary = summarizeKrbLocationAwareness({
    provinsi: "SUMATERA BARAT",
    kab_kota: "KOTA PADANG",
    volcano: { namobj: "MARAPI", indga: 2, remark: "KRB II" },
    volcano_advisory: { remark: "Pemodelan lahar (survei deliniasi akurat masih berlangsung)" },
    ground_movement: { unsur: "Tinggi", keterangan: "Sering terjadi gerakan tanah" },
    earthquake: { kelas: "Kawasan Rawan Bencana Gempabumi Tinggi" },
    tsunami: { unsur: "KRB Tsunami Tinggi", wilayah: "Sumatera Barat" },
  });

  assert.equal(summary.activeHazardsCount, 4);
  assert.equal(summary.hasVolcanoKrb, true);
  assert.equal(summary.hasVolcanoProvisionalAdvisory, true);
  assert.equal(summary.landslideLevel, "tinggi");
  assert.equal(summary.hasHighEarthquakeKrb, true);
  assert.equal(summary.hasTsunamiKrb, true);
  assert.ok(summary.operationalNotes.length >= 4);
});

test("14. Analisis profil elevasi DEM mendeteksi segmen lereng curam & sangat curam (>25%)", () => {
  // 3 titik dengan jarak horizontal ~500m per segmen:
  // segmen 1: +20m / 500m = 4% (landai)
  // segmen 2: +150m / 500m = ~30% (sangat curam > 25%)
  const sampledCoords: [number, number][] = [
    [113.0472, -8.1986],
    [113.0517, -8.1986],
    [113.0562, -8.1986],
  ];
  const profile = computeTerrainProfileFromElevations(sampledCoords, [400, 420, 570]);

  assert.equal(profile.available, true);
  assert.equal(profile.minElevationM, 400);
  assert.equal(profile.maxElevationM, 570);
  assert.equal(profile.steepSegmentCount, 1);
  assert.equal(profile.verySteepSegmentCount, 1);
  assert.ok((profile.maxSlopePct ?? 0) >= 25);
  assert.equal(profile.steepPoints.length, 1);
  assert.equal(profile.steepPoints[0].classification, "sangat_curam");
});

test("15. Deduplikasi fasilitas OSM menggabungkan duplikat nama/lokasi berdekatan", () => {
  const deduped = deduplicateFacilities([
    {
      id: "osm-1",
      name: "RSUD dr. Haryoto Lumajang",
      category: "hospital",
      coordinate: { lat: -8.1332, lng: 113.2248 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
    {
      id: "osm-2",
      name: "RSUD dr. Haryoto Lumajang",
      category: "hospital",
      coordinate: { lat: -8.1333, lng: 113.2249 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
    {
      id: "osm-3",
      name: "Puskesmas Candipuro",
      category: "clinic",
      coordinate: { lat: -8.1986, lng: 113.0472 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
  ]);

  assert.equal(deduped.length, 2);
});
