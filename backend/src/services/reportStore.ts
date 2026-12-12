import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  dbExpireOutdatedReports,
  dbInsertRoadReport,
  dbListRoadReports,
  dbUpdateRoadReport,
  isDatabaseAvailable,
  markDatabaseUnavailable,
} from "../lib/db/postgres";
import {
  findNearbyActiveReports,
  isReportExpiredByTime,
  validateVerificationTransition,
} from "../lib/geo/verificationRules";
import type {
  RoadConditionReport,
  RoadReportCategory,
  RoadReportSeverity,
  SessionUser,
  VerificationStatus,
} from "../types";

function getStoreFilePath(): string {
  const custom = process.env.REPORT_STORE_FILE?.trim();
  return custom || path.join(process.cwd(), ".cache", "road_reports_v3.json");
}

function createInitialSampleReports(): RoadConditionReport[] {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const reportedAt = new Date(now.getTime() - 45 * 60 * 1000).toISOString();

  return [
    {
      id: "rep-sample-001",
      roadName: "Jl. Pakem – Turi (Simulasi Hambatan Koridor Pakem – Sleman)",
      category: "volcanic_ash_thick",
      severity: "high",
      coordinate: { lat: -7.6592, lng: 110.3725 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - Gunung Api] Badan jalan tertutup material & jarak pandang terbatas pada jalur langsung Pakem menuju Sleman. Armada evakuasi/logistik dialihkan ke rute selatan.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: "volcano-MER",
        nearestHazardTitle: "Gunung Merapi",
        distanceKm: 14.3,
        note: "Terkorelasi spasial dengan koridor selatan G. Merapi.",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi oleh regu lapangan Posko Pakem (skenario awal demo).",
        },
      ],
    },
    {
      id: "rep-sample-002",
      roadName: "Jalur Perbukitan Sitinjau Lauik KM 19 (Simulasi Longsor / Gerakan Tanah)",
      category: "landslide_debris",
      severity: "critical",
      coordinate: { lat: -0.9512, lng: 100.4895 },
      affectedRadiusM: 300,
      description:
        "[Data Skenario Uji - Tanah Longsor] Material gerakan tanah menutup sebagian badan jalan lintas Padang – Solok pascahujan lebat & guncangan gempa.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: null,
        nearestHazardTitle: "Zona Kerentanan Gerakan Tanah Perbukitan",
        distanceKm: null,
        note: "Skenario uji hambatan tanah longsor pada koridor distribusi logistik.",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi petugas pos pantau jalur perbukitan.",
        },
      ],
    },
    {
      id: "rep-sample-003",
      roadName: "Jl. Samudera Pantai Padang (Simulasi Pembatasan Koridor Pesisir Tsunami)",
      category: "road_closed",
      severity: "high",
      coordinate: { lat: -0.9415, lng: 100.3525 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Gempa & Tsunami] Laporan awal pengalihan arus menjauhi jalan tepi pantai menuju jalur evakuasi timur (By Pass). Menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: null,
        nearestHazardTitle: "KRB Tsunami & Gempa Bumi Pesisir",
        distanceKm: null,
        note: "Berstatus Pending — ditampilkan sebagai peringatan saja, belum memicu penghindaran otomatis.",
      },
      auditTrail: [],
    },
  ];
}

const globalForReports = globalThis as unknown as {
  __geochainReports?: RoadConditionReport[];
  __geochainReportsPath?: string;
  __geochainDbSeeded?: boolean;
};

function loadReports(): RoadConditionReport[] {
  const storeFile = getStoreFilePath();
  if (globalForReports.__geochainReports && globalForReports.__geochainReportsPath === storeFile) {
    return globalForReports.__geochainReports;
  }

  try {
    if (fs.existsSync(storeFile)) {
      const parsed = JSON.parse(fs.readFileSync(storeFile, "utf8")) as RoadConditionReport[];
      if (Array.isArray(parsed)) {
        globalForReports.__geochainReports = parsed;
        globalForReports.__geochainReportsPath = storeFile;
        return parsed;
      }
    }
  } catch {
    // Fallback ke seed awal
  }

  const seeded = createInitialSampleReports();
  globalForReports.__geochainReports = seeded;
  globalForReports.__geochainReportsPath = storeFile;
  persistReports(seeded);
  return seeded;
}

export class ReportTransitionError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 409) {
    super(message);
    this.name = "ReportTransitionError";
    this.statusCode = statusCode;
  }
}

function persistReports(reports: RoadConditionReport[]) {
  const storeFile = getStoreFilePath();
  globalForReports.__geochainReports = reports;
  globalForReports.__geochainReportsPath = storeFile;
  try {
    const dir = path.dirname(storeFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmpFile = `${storeFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(reports, null, 2), "utf8");
    fs.renameSync(tmpFile, storeFile);
  } catch {
    // Ignore on read-only FS
  }
}

export function listRoadReports(): RoadConditionReport[] {
  const reports = loadReports();
  const now = Date.now();
  let changed = false;

  for (const rep of reports) {
    if (
      (rep.status === "Pending" ||
        rep.status === "Needs Confirmation" ||
        rep.status === "Verified") &&
      isReportExpiredByTime(rep.expiresAt, now)
    ) {
      rep.status = "Expired";
      changed = true;
    }
  }

  if (changed) persistReports(reports);
  return [...reports].sort(
    (a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
  );
}

export function getRoadReportById(reportId: string): RoadConditionReport | null {
  return listRoadReports().find((r) => r.id === reportId) ?? null;
}

export function createRoadReport(input: {
  roadName: string;
  category: RoadReportCategory;
  severity: RoadReportSeverity;
  coordinate: { lat: number; lng: number };
  affectedRadiusM: number;
  description: string;
  validHours: number;
  actor: SessionUser;
  magmaContext?: RoadConditionReport["magmaContext"];
}): RoadConditionReport {
  const reports = listRoadReports();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.validHours * 3600 * 1000);

  // Cek apakah ada laporan aktif lain dalam radius <= 250 m (indikasi duplikasi/penguatan lapangan)
  const nearby = findNearbyActiveReports(input.coordinate, input.category, reports, {
    radiusKm: 0.25,
    windowHours: 6,
    nowMs: now.getTime(),
  });

  let enrichedContext = input.magmaContext;
  if (nearby.length > 0) {
    const dupNote = `Terdapat ${nearby.length} laporan aktif lain dalam radius ~${Math.round(
      nearby[0].distanceKm * 1000
    )} m (${nearby[0].report.roadName} [${nearby[0].report.status}]).`;
    enrichedContext = enrichedContext
      ? { ...enrichedContext, note: `${enrichedContext.note} ${dupNote}` }
      : {
          nearestHazardId: null,
          nearestHazardTitle: null,
          distanceKm: null,
          note: dupNote,
        };
  }

  const created: RoadConditionReport = {
    id: `rep-${crypto.randomUUID().slice(0, 8)}`,
    roadName: input.roadName,
    category: input.category,
    severity: input.severity,
    coordinate: input.coordinate,
    affectedRadiusM: input.affectedRadiusM,
    description: input.description,
    reportedBy: {
      id: input.actor.id,
      name: input.actor.name,
      agency: input.actor.agency,
    },
    reportedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    status: "Pending",
    magmaContext: enrichedContext,
    auditTrail: [],
  };

  reports.unshift(created);
  persistReports(reports);
  return created;
}

export type UpdateVerificationOutcome =
  | { ok: true; report: RoadConditionReport }
  | { ok: false; code: "not_found" | "invalid_transition"; message: string };

export function updateRoadReportVerification(input: {
  reportId: string;
  toStatus: VerificationStatus;
  note: string;
  actor: SessionUser;
}): UpdateVerificationOutcome {
  const reports = listRoadReports();
  const target = reports.find((r) => r.id === input.reportId);
  if (!target) {
    return { ok: false, code: "not_found", message: "Laporan tidak ditemukan." };
  }

  const check = validateVerificationTransition(target.status, input.toStatus, target.expiresAt);
  if (!check.allowed) {
    return {
      ok: false,
      code: "invalid_transition",
      message: check.reason || "Perpindahan status tidak diizinkan.",
    };
  }

  const isExpiredByTime = new Date(target.expiresAt).getTime() <= Date.now();
  const isActivating =
    input.toStatus === "Verified" ||
    input.toStatus === "Pending" ||
    input.toStatus === "Needs Confirmation";

  if ((target.status === "Expired" || isExpiredByTime) && isActivating) {
    if (target.status !== "Expired") {
      target.status = "Expired";
      persistReports(reports);
    }
    throw new ReportTransitionError(
      "Laporan sudah kedaluwarsa dan tidak dapat diubah ke status aktif.",
      409
    );
  }

  const fromStatus = target.status;
  target.status = input.toStatus;
  target.auditTrail.unshift({
    at: new Date().toISOString(),
    actorId: input.actor.id,
    actorName: input.actor.name,
    actorAgency: input.actor.agency,
    fromStatus,
    toStatus: input.toStatus,
    note: input.note,
  });

  persistReports(reports);
  return { ok: true, report: target };
}

// ============================================================================
// ASYNC POSTGRESQL (SUPABASE) WRAPPERS WITH LOCAL FALLBACK
// ============================================================================

export async function listRoadReportsAsync(): Promise<RoadConditionReport[]> {
  if (!isDatabaseAvailable()) {
    return listRoadReports();
  }

  try {
    await dbExpireOutdatedReports(new Date().toISOString());
    let reports = await dbListRoadReports();

    if (reports.length === 0 && !globalForReports.__geochainDbSeeded) {
      const seeded = createInitialSampleReports();
      for (const rep of seeded) {
        await dbInsertRoadReport(rep);
      }
      globalForReports.__geochainDbSeeded = true;
      reports = await dbListRoadReports();
    } else if (reports.length > 0) {
      globalForReports.__geochainDbSeeded = true;
    }

    return reports;
  } catch (err) {
    markDatabaseUnavailable(err);
    return listRoadReports();
  }
}

export async function getRoadReportByIdAsync(
  reportId: string
): Promise<RoadConditionReport | null> {
  if (!isDatabaseAvailable()) {
    return getRoadReportById(reportId);
  }
  const reports = await listRoadReportsAsync();
  return reports.find((r) => r.id === reportId) ?? null;
}

export async function createRoadReportAsync(input: {
  roadName: string;
  category: RoadReportCategory;
  severity: RoadReportSeverity;
  coordinate: { lat: number; lng: number };
  affectedRadiusM: number;
  description: string;
  validHours: number;
  actor: SessionUser;
  magmaContext?: RoadConditionReport["magmaContext"];
}): Promise<RoadConditionReport> {
  if (!isDatabaseAvailable()) {
    return createRoadReport(input);
  }

  try {
    const reports = await listRoadReportsAsync();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + input.validHours * 3600 * 1000);

    const nearby = findNearbyActiveReports(input.coordinate, input.category, reports, {
      radiusKm: 0.25,
      windowHours: 6,
      nowMs: now.getTime(),
    });

    let enrichedContext = input.magmaContext;
    if (nearby.length > 0) {
      const dupNote = `Terdapat ${nearby.length} laporan aktif lain dalam radius ~${Math.round(
        nearby[0].distanceKm * 1000
      )} m (${nearby[0].report.roadName} [${nearby[0].report.status}]).`;
      enrichedContext = enrichedContext
        ? { ...enrichedContext, note: `${enrichedContext.note} ${dupNote}` }
        : {
            nearestHazardId: null,
            nearestHazardTitle: null,
            distanceKm: null,
            note: dupNote,
          };
    }

    const created: RoadConditionReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      roadName: input.roadName,
      category: input.category,
      severity: input.severity,
      coordinate: input.coordinate,
      affectedRadiusM: input.affectedRadiusM,
      description: input.description,
      reportedBy: {
        id: input.actor.id,
        name: input.actor.name,
        agency: input.actor.agency,
      },
      reportedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: "Pending",
      magmaContext: enrichedContext,
      auditTrail: [],
    };

    await dbInsertRoadReport(created);
    return created;
  } catch (err) {
    markDatabaseUnavailable(err);
    return createRoadReport(input);
  }
}

export async function updateRoadReportVerificationAsync(input: {
  reportId: string;
  toStatus: VerificationStatus;
  note: string;
  actor: SessionUser;
}): Promise<UpdateVerificationOutcome> {
  if (!isDatabaseAvailable()) {
    return updateRoadReportVerification(input);
  }

  try {
    const reports = await listRoadReportsAsync();
    const target = reports.find((r) => r.id === input.reportId);
    if (!target) {
      return { ok: false, code: "not_found", message: "Laporan tidak ditemukan." };
    }

    const check = validateVerificationTransition(target.status, input.toStatus, target.expiresAt);
    if (!check.allowed) {
      return {
        ok: false,
        code: "invalid_transition",
        message: check.reason || "Perpindahan status tidak diizinkan.",
      };
    }

    const isExpiredByTime = new Date(target.expiresAt).getTime() <= Date.now();
    const isActivating =
      input.toStatus === "Verified" ||
      input.toStatus === "Pending" ||
      input.toStatus === "Needs Confirmation";

    if ((target.status === "Expired" || isExpiredByTime) && isActivating) {
      if (target.status !== "Expired") {
        target.status = "Expired";
        await dbUpdateRoadReport(target);
      }
      throw new ReportTransitionError(
        "Laporan sudah kedaluwarsa dan tidak dapat diubah ke status aktif.",
        409
      );
    }

    const fromStatus = target.status;
    target.status = input.toStatus;
    target.auditTrail.unshift({
      at: new Date().toISOString(),
      actorId: input.actor.id,
      actorName: input.actor.name,
      actorAgency: input.actor.agency,
      fromStatus,
      toStatus: input.toStatus,
      note: input.note,
    });

    await dbUpdateRoadReport(target);
    return { ok: true, report: target };
  } catch (err) {
    if (err instanceof ReportTransitionError) throw err;
    markDatabaseUnavailable(err);
    return updateRoadReportVerification(input);
  }
}
