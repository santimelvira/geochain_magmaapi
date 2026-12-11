import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type {
  RoadConditionReport,
  RoadReportCategory,
  RoadReportSeverity,
  SessionUser,
  VerificationStatus,
} from "../types";

function getStoreFilePath(): string {
  const custom = process.env.REPORT_STORE_FILE?.trim();
  return custom || path.join(process.cwd(), ".cache", "road_reports_v2.json");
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
        "[Data Skenario Uji] Badan jalan tertutup material & jarak pandang terbatas pada jalur langsung Pakem menuju Sleman. Armada evakuasi/logistik dialihkan ke rute selatan.",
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
      roadName: "Jembatan Penghubung Candipuro – Pronojiwo (Simulasi)",
      category: "flooded_lahar",
      severity: "critical",
      coordinate: { lat: -8.2042, lng: 113.0055 },
      affectedRadiusM: 400,
      description:
        "[Data Skenario Uji] Laporan awal peningkatan debit aliran material di sekitar jalur lintas selatan. Masih menunggu konfirmasi visual regu lapangan.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: "volcano-SMR",
        nearestHazardTitle: "Gunung Semeru",
        distanceKm: 14.1,
        note: "Berstatus Pending — ditampilkan sebagai peringatan saja, belum memicu penghindaran rute otomatis.",
      },
      auditTrail: [],
    },
  ];
}

const globalForReports = globalThis as unknown as {
  __geochainReports?: RoadConditionReport[];
  __geochainReportsPath?: string;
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
      new Date(rep.expiresAt).getTime() <= now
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
  const reports = loadReports();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.validHours * 3600 * 1000);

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
    magmaContext: input.magmaContext,
    auditTrail: [],
  };

  reports.unshift(created);
  persistReports(reports);
  return created;
}

export function updateRoadReportVerification(input: {
  reportId: string;
  toStatus: VerificationStatus;
  note: string;
  actor: SessionUser;
}): RoadConditionReport | null {
  const reports = loadReports();
  const target = reports.find((r) => r.id === input.reportId);
  if (!target) return null;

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
  return target;
}
