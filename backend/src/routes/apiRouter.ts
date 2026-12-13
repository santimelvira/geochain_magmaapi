import { Router, type Request, type Response } from "express";
import { getServerEnv } from "../config/env";
import {
  authenticateStakeholder,
  clearSessionCookie,
  getRequestUser,
  hasRole,
  safeEqual,
  writeSessionCookie,
} from "../lib/auth/session";
import {
  buildFacilitiesGeoJson,
  buildHazardsGeoJson,
  buildRoadReportsGeoJson,
} from "../lib/geo/geojson";
import {
  buildAvoidMultiPolygon,
  evaluateFacilityExposure,
  haversineDistanceKm,
} from "../lib/geo/spatial";
import {
  createAidDispatchSchema,
  createRoadReportSchema,
  locationLookupSchema,
  loginSchema,
  osmQuerySchema,
  routeRequestSchema,
  updateAidDispatchStatusSchema,
  verifyRoadReportSchema,
} from "../lib/validation/schemas";
import {
  createManualAidDispatchAsync,
  listAidDispatchesAsync,
  syncAutoDispatchesFromMagma,
  updateAidDispatchStatusAsync,
} from "../services/dispatchService";
import { getMagmaHazardFeed, lookupMagmaLocationAwareness } from "../services/magmaService";
import { getStudyAreaFacilities } from "../services/osmService";
import { isDatabaseConfigured } from "../lib/db/postgres";
import {
  createRoadReportAsync,
  getRoadReportByIdAsync,
  listRoadReportsAsync,
  ReportTransitionError,
  updateRoadReportVerificationAsync,
} from "../services/reportStore";
import {
  planEmergencyRoute,
  RoutingServiceError,
} from "../services/routingService";
import type { NormalizedHazardEvent } from "../types";

export const apiRouter = Router();

// Health check
apiRouter.get("/health", (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      service: "geochain-backend",
      status: "ok",
      storage: isDatabaseConfigured() ? "postgresql" : "local_file_cache",
      timestamp: new Date().toISOString(),
    },
  });
});

// Auth endpoints
apiRouter.get("/auth/login", (req: Request, res: Response) => {
  const user = getRequestUser(req);
  res.json({ success: true, data: { user } });
});

apiRouter.post("/auth/login", (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message || "Input login tidak valid.",
    });
    return;
  }

  const user = authenticateStakeholder(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(401).json({
      success: false,
      error: "Email atau kata sandi petugas tidak sesuai.",
    });
    return;
  }

  writeSessionCookie(res, user);
  res.json({ success: true, data: { user } });
});

apiRouter.delete("/auth/login", (_req: Request, res: Response) => {
  clearSessionCookie(res);
  res.json({ success: true, data: { loggedOut: true } });
});

// MAGMA Hazard Feed (server-side proxy + persistent cache)
apiRouter.get("/magma", async (_req: Request, res: Response) => {
  try {
    const result = await getMagmaHazardFeed();
    res.json({
      success: true,
      data: result.data,
      attribution: result.attribution,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal mengambil data resmi API MAGMA.";
    res.status(502).json({ success: false, data: null, error: message });
  }
});

// MAGMA Official KRB Point-in-Polygon Lookup
apiRouter.get("/magma/location", async (req: Request, res: Response) => {
  const parsed = locationLookupSchema.safeParse({
    lat: req.query.lat,
    lng: req.query.lng,
  });

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error:
        "Koordinat harus berada di dalam wilayah Indonesia (lat -11.5..6.5, lng 94.5..141.5).",
    });
    return;
  }

  try {
    const result = await lookupMagmaLocationAwareness(parsed.data.lat, parsed.data.lng);
    res.json({
      success: true,
      data: result.data,
      attribution: result.attribution,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengecek zona KRB MAGMA.";
    res.status(502).json({ success: false, data: null, error: message });
  }
});

// OpenStreetMap Facilities enriched with MAGMA proximity
apiRouter.get("/osm", async (req: Request, res: Response) => {
  const parsed = osmQuerySchema.safeParse({
    studyAreaId: typeof req.query.studyAreaId === "string" ? req.query.studyAreaId : undefined,
  });

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: "Parameter studyAreaId tidak valid.",
    });
    return;
  }

  try {
    const osmPayload = await getStudyAreaFacilities(parsed.data.studyAreaId);
    let facilities = osmPayload.facilities;
    let attribution = undefined;

    try {
      const magma = await getMagmaHazardFeed();
      attribution = magma.attribution;
      const allHazards = [
        ...magma.data.volcanoes,
        ...magma.data.eruptions,
        ...magma.data.earthquakes,
        ...magma.data.groundMovements,
      ];
      facilities = osmPayload.facilities.map((f) => evaluateFacilityExposure(f, allHazards));
    } catch (err) {
      console.warn(
        `[geochain-backend] Gagal memperkaya paparan OSM dengan data MAGMA: ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
      // Tetap kembalikan fasilitas OSM dengan exposureLevel="unknown"
    }

    res.json({
      success: true,
      data: {
        ...osmPayload,
        facilities,
      },
      attribution,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengambil data fasilitas OSM.";
    res.status(502).json({ success: false, data: null, error: message });
  }
});

// GeoTrust Road Condition Reports
apiRouter.get("/reports", async (req: Request, res: Response) => {
  const statusFilter = typeof req.query.status === "string" ? req.query.status.trim() : "";
  const categoryFilter = typeof req.query.category === "string" ? req.query.category.trim() : "";

  try {
    const allReports = await listRoadReportsAsync();
    const reports = allReports.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (categoryFilter && r.category !== categoryFilter) return false;
      return true;
    });
    res.json({ success: true, data: reports });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat daftar laporan kondisi jalan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

apiRouter.get("/reports/:id", async (req: Request, res: Response) => {
  try {
    const report = await getRoadReportByIdAsync(String(req.params.id || ""));
    if (!report) {
      res.status(404).json({
        success: false,
        data: null,
        error: "Laporan tidak ditemukan.",
      });
      return;
    }
    res.json({ success: true, data: report });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat detail laporan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

apiRouter.post("/reports", async (req: Request, res: Response) => {
  const user = getRequestUser(req);
  if (!hasRole(user, ["officer", "verifier"])) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Autentikasi petugas/relawan diperlukan untuk mengirim laporan kondisi jalan.",
    });
    return;
  }

  const parsed = createRoadReportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Data laporan tidak valid.",
    });
    return;
  }

  let magmaContext = undefined;
  try {
    const feed = await getMagmaHazardFeed();
    const hazards = [
      ...feed.data.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2),
      ...feed.data.eruptions,
      ...feed.data.earthquakes,
      ...feed.data.groundMovements,
    ];
    let minDist = Number.POSITIVE_INFINITY;
    let nearest = null;
    for (const h of hazards) {
      const d = haversineDistanceKm(parsed.data.coordinate, h.coordinate);
      if (d < minDist) {
        minDist = d;
        nearest = h;
      }
    }
    if (nearest) {
      magmaContext = {
        nearestHazardId: nearest.id,
        nearestHazardTitle: nearest.title,
        distanceKm: minDist,
        note:
          minDist <= 25
            ? `Berjarak ~${minDist} km dari ${nearest.title} (${nearest.officialStatus}). Menunggu verifikasi petugas.`
            : `Berjarak ~${minDist} km dari kejadian aktif MAGMA terdekat (${nearest.title}). Perlu konfirmasi lapangan.`,
      };
    }
  } catch (err) {
    console.warn(
      `[geochain-backend] Gagal menambahkan konteks MAGMA pada laporan baru: ${
        err instanceof Error ? err.message : "unknown error"
      }`
    );
    // Lanjutkan tanpa konteks MAGMA jika upstream sementara tidak tersedia
  }

  try {
    const created = await createRoadReportAsync({
      ...parsed.data,
      actor: user!,
      magmaContext,
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyimpan laporan kondisi jalan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

// Verification Queue Action (Verifier RBAC)
apiRouter.post("/verification", async (req: Request, res: Response) => {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Silakan login sebagai verifikator terlebih dahulu.",
    });
    return;
  }

  if (!hasRole(user, ["verifier"])) {
    res.status(403).json({
      success: false,
      data: null,
      error:
        "Hanya akun berwenang (Verifikator Pusdalops) yang dapat mengubah status verifikasi.",
    });
    return;
  }

  const parsed = verifyRoadReportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Input verifikasi tidak valid.",
    });
    return;
  }

  try {
    const outcome = await updateRoadReportVerificationAsync({
      ...parsed.data,
      actor: user,
    });

    if (!outcome.ok) {
      res.status(outcome.code === "not_found" ? 404 : 409).json({
        success: false,
        data: null,
        error: outcome.message,
      });
      return;
    }

    res.json({ success: true, data: outcome.report });
  } catch (err) {
    if (err instanceof ReportTransitionError) {
      res.status(err.statusCode).json({ success: false, data: null, error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : "Gagal memperbarui status verifikasi.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

// RESTful PATCH /api/reports/:id compatibility (mendukung sesi verifier maupun Bearer REVIEWER_TOKEN)
apiRouter.patch("/reports/:id", async (req: Request, res: Response) => {
  const sessionUser = getRequestUser(req);
  const { reviewerToken } = getServerEnv();
  const bearerHeader = typeof req.headers.authorization === "string" ? req.headers.authorization : "";
  const hasValidBearer =
    Boolean(reviewerToken) && safeEqual(bearerHeader, `Bearer ${reviewerToken}`);

  if (!hasRole(sessionUser, ["verifier"]) && !hasValidBearer) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Hanya Verifikator Pusdalops berwenang yang dapat memperbarui status laporan.",
    });
    return;
  }

  const rawStatus = typeof req.body?.status === "string" ? req.body.status : req.body?.toStatus;
  const mappedStatus =
    rawStatus === "New"
      ? "Pending"
      : rawStatus === "Reviewed"
        ? "Needs Confirmation"
        : rawStatus;

  const parsed = verifyRoadReportSchema.safeParse({
    reportId: String(req.params.id || ""),
    toStatus: mappedStatus,
    note:
      typeof req.body?.note === "string" && req.body.note.trim().length >= 3
        ? req.body.note
        : `Status diperbarui menjadi ${mappedStatus}.`,
  });

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Status verifikasi tidak valid.",
    });
    return;
  }

  const actor = sessionUser ?? {
    id: "usr-reviewer-token",
    email: "reviewer@geochain.local",
    name: "Reviewer Token Pusdalops",
    role: "verifier" as const,
    agency: "Pusdalops BPBD",
  };

  try {
    const outcome = await updateRoadReportVerificationAsync({
      ...parsed.data,
      actor,
    });

    if (!outcome.ok) {
      res.status(outcome.code === "not_found" ? 404 : 409).json({
        success: false,
        data: null,
        error: outcome.message,
      });
      return;
    }

    res.json({ success: true, data: outcome.report });
  } catch (err) {
    if (err instanceof ReportTransitionError) {
      res.status(err.statusCode).json({ success: false, data: null, error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : "Gagal memperbarui status laporan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

// GeoJSON & Spatial Impact Summary Endpoint (Modul GIS RFC 7946)
apiRouter.get("/geo/analysis", async (req: Request, res: Response) => {
  const parsed = osmQuerySchema.safeParse({
    studyAreaId: typeof req.query.studyAreaId === "string" ? req.query.studyAreaId : undefined,
  });

  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: "Parameter studyAreaId tidak valid.",
    });
    return;
  }

  try {
    const [magma, osmPayload] = await Promise.all([
      getMagmaHazardFeed(),
      getStudyAreaFacilities(parsed.data.studyAreaId),
    ]);

    const allHazards = [
      ...magma.data.volcanoes,
      ...magma.data.eruptions,
      ...magma.data.earthquakes,
      ...magma.data.groundMovements,
    ];
    const evaluatedFacilities = osmPayload.facilities.map((f) =>
      evaluateFacilityExposure(f, allHazards)
    );
    const reports = await listRoadReportsAsync();
    const avoidZones = buildAvoidMultiPolygon(reports);

    res.json({
      success: true,
      data: {
        studyAreaId: osmPayload.studyAreaId,
        summary: {
          totalHazards: allHazards.length,
          elevatedVolcanoes: magma.data.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2).length,
          totalFacilities: evaluatedFacilities.length,
          highProximityFacilities: evaluatedFacilities.filter(
            (f) => f.exposureLevel === "high_proximity"
          ).length,
          watchFacilities: evaluatedFacilities.filter((f) => f.exposureLevel === "watch").length,
          activeVerifiedClosures: avoidZones.usedIds.length,
          pendingReports: reports.filter(
            (r) => r.status === "Pending" || r.status === "Needs Confirmation"
          ).length,
        },
        layers: {
          hazards: buildHazardsGeoJson(allHazards),
          facilities: buildFacilitiesGeoJson(evaluatedFacilities),
          roadReports: buildRoadReportsGeoJson(reports),
          avoidMultiPolygon: avoidZones.polygons,
        },
      },
      attribution: magma.attribution,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyusun analisis GeoJSON.";
    res.status(502).json({ success: false, data: null, error: message });
  }
});

// GeoRoute Emergency Routing
apiRouter.post("/routing", async (req: Request, res: Response) => {
  const parsed = routeRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Parameter permintaan rute tidak valid.",
    });
    return;
  }

  try {
    let hazards: NormalizedHazardEvent[] = [];
    let attribution = undefined;

    try {
      const feed = await getMagmaHazardFeed();
      attribution = feed.attribution;
      hazards = [
        ...feed.data.volcanoes,
        ...feed.data.eruptions,
        ...feed.data.earthquakes,
        ...feed.data.groundMovements,
      ];
    } catch (err) {
      console.warn(
        `[geochain-backend] Gagal memuat konteks MAGMA untuk routing: ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
      // Lanjutkan routing dengan catatan keterbatasan
    }

    const reports = await listRoadReportsAsync();
    const plan = await planEmergencyRoute(parsed.data, hazards, reports);

    res.json({
      success: true,
      data: plan,
      attribution,
    });
  } catch (err) {
    const statusCode = err instanceof RoutingServiceError ? err.statusCode : 500;
    const message = err instanceof Error ? err.message : "Gagal menghitung rute darurat.";
    res.status(statusCode).json({ success: false, data: null, error: message });
  }
});

// Aid Dispatch & Agency Notifications (Khusus Verifikator Pusdalops)
apiRouter.get("/dispatches", async (req: Request, res: Response) => {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Silakan login sebagai Verifikator Pusdalops terlebih dahulu.",
    });
    return;
  }
  if (!hasRole(user, ["verifier"])) {
    res.status(403).json({
      success: false,
      data: null,
      error: "Akses ditolak. Fitur Distribusi Dinas hanya tersedia untuk peran Verifikator Pusdalops.",
    });
    return;
  }

  const agencyFilter = typeof req.query.agency === "string" ? req.query.agency.trim() : "";
  const statusFilter = typeof req.query.status === "string" ? req.query.status.trim() : "";
  const shouldSync = req.query.sync !== "false";

  try {
    let orders;
    let attribution = undefined;
    let newlyCreated = 0;

    if (shouldSync) {
      try {
        const feed = await getMagmaHazardFeed();
        attribution = feed.attribution;
        const synced = await syncAutoDispatchesFromMagma(feed.data);
        orders = synced.orders;
        newlyCreated = synced.createdCount;
      } catch (syncErr) {
        console.warn(
          `[geochain-backend] Auto-sync dispatch dari MAGMA dilewati: ${
            syncErr instanceof Error ? syncErr.message : "unknown error"
          }`
        );
        orders = await listAidDispatchesAsync();
      }
    } else {
      orders = await listAidDispatchesAsync();
    }

    const filtered = orders.filter((o) => {
      if (agencyFilter && o.agencyCode !== agencyFilter) return false;
      if (statusFilter && o.status !== statusFilter) return false;
      return true;
    });

    res.json({
      success: true,
      data: {
        orders: filtered,
        newlyCreated,
        totalCount: orders.length,
      },
      attribution,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat daftar distribusi bantuan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

apiRouter.post("/dispatches", async (req: Request, res: Response) => {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Silakan login sebagai Verifikator Pusdalops terlebih dahulu.",
    });
    return;
  }
  if (!hasRole(user, ["verifier"])) {
    res.status(403).json({
      success: false,
      data: null,
      error: "Akses ditolak. Hanya Verifikator Pusdalops yang dapat mengirim instruksi bantuan dinas.",
    });
    return;
  }

  const parsed = createAidDispatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Data instruksi bantuan tidak valid.",
    });
    return;
  }

  try {
    const created = await createManualAidDispatchAsync({
      ...parsed.data,
      actor: user!,
    });
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menyimpan instruksi bantuan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});

apiRouter.patch("/dispatches/:id", async (req: Request, res: Response) => {
  const user = getRequestUser(req);
  if (!user) {
    res.status(401).json({
      success: false,
      data: null,
      error: "Silakan login sebagai Verifikator Pusdalops terlebih dahulu.",
    });
    return;
  }
  if (!hasRole(user, ["verifier"])) {
    res.status(403).json({
      success: false,
      data: null,
      error: "Akses ditolak. Hanya Verifikator Pusdalops yang dapat memperbarui status distribusi bantuan.",
    });
    return;
  }

  const parsed = updateAidDispatchStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      data: null,
      error: parsed.error.issues[0]?.message || "Status distribusi tidak valid.",
    });
    return;
  }

  try {
    const updated = await updateAidDispatchStatusAsync({
      dispatchId: String(req.params.id || ""),
      toStatus: parsed.data.toStatus,
      note: parsed.data.note,
      actor: user!,
    });
    if (!updated) {
      res.status(404).json({
        success: false,
        data: null,
        error: "Instruksi distribusi bantuan tidak ditemukan.",
      });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui status bantuan.";
    res.status(503).json({ success: false, data: null, error: message });
  }
});
