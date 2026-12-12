import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createSessionToken, hasRole, safeEqual, verifySessionToken } from "../src/lib/auth/session";
import {
  buildAvoidMultiPolygon,
  computeDetourWaypoints,
  haversineDistanceKm,
} from "../src/lib/geo/spatial";
import { createRoadReportSchema, indonesiaCoordinateSchema } from "../src/lib/validation/schemas";
import {
  analyzeElevationSamples,
  buildTerrainSlopeWarning,
} from "../src/services/elevationService";
import { deduplicateFacilities } from "../src/services/osmService";
import {
  createRoadReport,
  updateRoadReportVerification,
} from "../src/services/reportStore";
import { planEmergencyRoute, RoutingServiceError } from "../src/services/routingService";
import type { RoadConditionReport, SessionUser } from "../src/types";

const mockVerifier: SessionUser = {
  id: "usr-test-verifier",
  email: "verifier@test.local",
  name: "Test Verifier",
  role: "verifier",
  agency: "BPBD Test",
};

test("indonesiaCoordinateSchema rejects coordinates outside Indonesia", () => {
  assert.equal(indonesiaCoordinateSchema.safeParse({ lat: -7.65, lng: 110.42 }).success, true);
  assert.equal(indonesiaCoordinateSchema.safeParse({ lat: 0, lng: 0 }).success, false);
  assert.equal(indonesiaCoordinateSchema.safeParse({ lat: 35.68, lng: 139.76 }).success, false);
});

test("createRoadReportSchema enforces minimum description and radius bounds", () => {
  const invalid = createRoadReportSchema.safeParse({
    roadName: "Jl. Uji",
    category: "road_closed",
    severity: "high",
    coordinate: { lat: -7.65, lng: 110.4 },
    affectedRadiusM: 10,
    description: "pendek",
  });
  assert.equal(invalid.success, false);
});

test("session token round-trip, tampering rejection, and RBAC hasRole", () => {
  const token = createSessionToken(mockVerifier);
  const verified = verifySessionToken(token);
  assert.deepEqual(verified, mockVerifier);
  assert.equal(verifySessionToken(`${token}tampered`), null);
  assert.equal(hasRole(mockVerifier, ["verifier"]), true);
  assert.equal(hasRole(mockVerifier, ["officer"]), false);
  assert.equal(safeEqual("abc123", "abc123"), true);
  assert.equal(safeEqual("abc123", "abc124"), false);
});

test("computeDetourWaypoints scales offset beyond large affectedRadiusM", () => {
  const closure: RoadConditionReport = {
    id: "rep-large",
    roadName: "Jl. Besar",
    category: "road_closed",
    severity: "critical",
    coordinate: { lat: -7.66, lng: 110.38 },
    affectedRadiusM: 5000,
    description: "Penutupan radius 5 km untuk uji detour.",
    reportedBy: { id: "u1", name: "Petugas", agency: "BPBD" },
    reportedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 3600_000).toISOString(),
    status: "Verified",
    auditTrail: [],
  };

  const [left, right] = computeDetourWaypoints(
    { lat: -7.6647, lng: 110.4184 },
    { lat: -7.6869, lng: 110.3418 },
    closure
  );

  assert.ok(haversineDistanceKm(closure.coordinate, left) > 5);
  assert.ok(haversineDistanceKm(closure.coordinate, right) > 5);
});

test("buildAvoidMultiPolygon only includes non-expired Verified reports", () => {
  const future = new Date(Date.now() + 3600_000).toISOString();
  const past = new Date(Date.now() - 3600_000).toISOString();
  const base: Omit<RoadConditionReport, "id" | "status" | "expiresAt"> = {
    roadName: "Jl. Uji",
    category: "road_closed",
    severity: "high",
    coordinate: { lat: -7.66, lng: 110.38 },
    affectedRadiusM: 300,
    description: "Laporan uji avoid polygon.",
    reportedBy: { id: "u1", name: "Petugas", agency: "BPBD" },
    reportedAt: new Date().toISOString(),
    auditTrail: [],
  };

  const result = buildAvoidMultiPolygon([
    { ...base, id: "r-verified", status: "Verified", expiresAt: future },
    { ...base, id: "r-pending", status: "Pending", expiresAt: future },
    { ...base, id: "r-expired", status: "Verified", expiresAt: past },
  ]);

  assert.deepEqual(result.usedIds, ["r-verified"]);
  assert.equal(result.polygons?.type, "MultiPolygon");
});

test("planEmergencyRoute throws RoutingServiceError (502) when ORS and OSRM fail", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error("Simulated upstream failure");
  }) as typeof fetch;

  try {
    await assert.rejects(
      () =>
        planEmergencyRoute(
          {
            origin: { lat: -7.6647, lng: 110.4184 },
            destination: { lat: -7.6869, lng: 110.3418 },
            missionType: "evacuation",
            avoidVerifiedClosures: true,
          },
          [],
          []
        ),
      (err: unknown) => err instanceof RoutingServiceError && err.statusCode === 502
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("updateRoadReportVerification rejects activating an Expired report", () => {
  const prevEnvStore = process.env.REPORT_STORE_FILE;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "geochain-report-test-"));
  const tmpStoreFile = path.join(tmpDir, "road_reports.json");
  process.env.REPORT_STORE_FILE = tmpStoreFile;

  try {
    const created = createRoadReport({
      roadName: "Jl. Uji Kedaluwarsa",
      category: "landslide_debris",
      severity: "high",
      coordinate: { lat: -7.65, lng: 110.4 },
      affectedRadiusM: 250,
      description: "Laporan uji transisi kedaluwarsa.",
      validHours: 1,
      actor: mockVerifier,
    });

    // Paksa status menjadi Expired terlebih dahulu
    const expiredOutcome = updateRoadReportVerification({
      reportId: created.id,
      toStatus: "Expired",
      note: "Tandai kedaluwarsa untuk pengujian.",
      actor: mockVerifier,
    });
    assert.equal(expiredOutcome.ok, true);

    const reactivateOutcome = updateRoadReportVerification({
      reportId: created.id,
      toStatus: "Verified",
      note: "Coba aktifkan kembali.",
      actor: mockVerifier,
    });
    assert.equal(reactivateOutcome.ok, false);
    if (!reactivateOutcome.ok) {
      assert.equal(reactivateOutcome.code, "invalid_transition");
    }

    assert.equal(fs.existsSync(tmpStoreFile), true);
  } finally {
    if (prevEnvStore === undefined) {
      delete process.env.REPORT_STORE_FILE;
    } else {
      process.env.REPORT_STORE_FILE = prevEnvStore;
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("analyzeElevationSamples detects steep terrain and generates automatic warning", () => {
  // ~1 km horizontal with 120 m vertical climb (~12% slope >= 8%)
  const coords: [number, number][] = [
    [122.70787, -8.52631],
    [122.71687, -8.52631],
  ];
  const profile = analyzeElevationSamples(coords, [200, 320]);
  assert.ok(profile);
  assert.equal(profile.minElevationM, 200);
  assert.equal(profile.maxElevationM, 320);
  assert.equal(profile.steepSegmentCount, 1);
  assert.ok(profile.maxSlopePercent >= 10);

  const warning = buildTerrainSlopeWarning(profile);
  assert.ok(warning);
  assert.equal(warning.sourceType, "terrain_slope");
  assert.equal(warning.severity, "warning");
});

test("deduplicateFacilities merges nearby duplicate OSM node and way keeping fuller name", () => {
  const result = deduplicateFacilities([
    {
      id: "osm-node-1",
      name: "RSUD Larantuka",
      category: "hospital",
      coordinate: { lat: -8.31573, lng: 123.01521 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
    {
      id: "osm-way-2",
      name: "Rumah Sakit Umum Daerah dr. Hendrikus Fernandez Larantuka",
      category: "hospital",
      coordinate: { lat: -8.31571, lng: 123.01511 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-3",
      name: "Puskesmas Boru",
      category: "clinic",
      coordinate: { lat: -8.52631, lng: 122.70787 },
      source: "OpenStreetMap (Overpass)",
      exposureLevel: "unknown",
    },
  ]);

  assert.equal(result.length, 2);
  assert.equal(result[0].name, "Rumah Sakit Umum Daerah dr. Hendrikus Fernandez Larantuka");
  assert.equal(result[1].name, "Puskesmas Boru");
});
