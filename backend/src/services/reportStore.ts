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
  return custom || path.join(process.cwd(), ".cache", "road_reports_v6.json");
}

function createInitialSampleReports(): RoadConditionReport[] {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const reportedAt = new Date(now.getTime() - 45 * 60 * 1000).toISOString();

  return [
    {
      id: "rep-sample-ntt-001",
      roadName: "Jl. Koridor Pesisir Selatan Titehena – Kongga (Simulasi Hambatan G. Lewotobi)",
      category: "volcanic_ash_thick",
      severity: "high",
      coordinate: { lat: -8.39471, lng: 122.85277 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - Flores Timur, NTT] Material abu vulkanik tebal & jarak pandang terbatas pada segmen Trans Flores koridor Boru – Larantuka. Armada evakuasi/logistik disarankan menggunakan jalur alternatif.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Flores Timur",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: "volcano-LWL",
        nearestHazardTitle: "Gunung Lewotobi Laki-laki",
        distanceKm: 13.9,
        note: "Terkorelasi spasial dengan koridor evakuasi G. Lewotobi – Larantuka (NTT).",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi regu lapangan pos pantau Lewolaga (skenario uji koridor NTT).",
        },
      ],
    },
    {
      id: "rep-sample-ntt-002",
      roadName: "Jl. Trans Flores Segmen Kongga – Larantuka (Simulasi Laporan Awal Longsor)",
      category: "landslide_debris",
      severity: "medium",
      coordinate: { lat: -8.37589, lng: 122.88005 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Flores Timur, NTT] Laporan awal guguran material tanah di bahu jalan perbukitan menuju Larantuka. Berstatus Pending — tampil sebagai peringatan awal sambil menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Flores Timur",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: "volcano-LWL",
        nearestHazardTitle: "Gunung Lewotobi Laki-laki",
        distanceKm: 21.8,
        note: "Berstatus Pending — ditampilkan sebagai peringatan saja, belum memicu penghindaran otomatis.",
      },
      auditTrail: [],
    },
    {
      id: "rep-sample-001",
      roadName: "Jl. Pakem – Sleman Selatan (Simulasi Hambatan Koridor G. Merapi)",
      category: "volcanic_ash_thick",
      severity: "high",
      coordinate: { lat: -7.67443, lng: 110.3602 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - DIY & Jateng] Badan jalan tertutup material abu & jarak pandang terbatas pada jalur langsung Pakem menuju Sleman. Armada evakuasi/logistik dialihkan ke rute alternatif.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Sleman",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: "volcano-MER",
        nearestHazardTitle: "Gunung Merapi",
        distanceKm: 15.2,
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
      id: "rep-sample-merapi-002",
      roadName: "Jl. Koridor Turi – Tempel (Simulasi Laporan Awal Lahar G. Merapi)",
      category: "flooded_lahar",
      severity: "medium",
      coordinate: { lat: -7.64878, lng: 110.36332 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - DIY & Jateng] Laporan awal peningkatan debit aliran sungai berhulu Merapi di dekat jembatan koridor utara. Berstatus Pending — menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Sleman",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: "volcano-MER",
        nearestHazardTitle: "Gunung Merapi",
        distanceKm: 13.1,
        note: "Berstatus Pending — ditampilkan sebagai peringatan awal.",
      },
      auditTrail: [],
    },
    {
      id: "rep-sample-semeru-001",
      roadName: "Jl. Pasirian – Candipuro (Simulasi Hambatan Lahar G. Semeru)",
      category: "flooded_lahar",
      severity: "critical",
      coordinate: { lat: -8.22712, lng: 113.14079 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - Jawa Timur] Aliran material lahar dingin menutup akses jalur selatan Candipuro menuju Lumajang. Armada darurat dialihkan melalui koridor alternatif utara.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Lumajang",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: "volcano-SMR",
        nearestHazardTitle: "Gunung Semeru",
        distanceKm: 27.4,
        note: "Terkorelasi spasial dengan koridor evakuasi G. Semeru (Jawa Timur).",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi petugas pos pantau Candipuro (skenario uji Jawa Timur).",
        },
      ],
    },
    {
      id: "rep-sample-semeru-002",
      roadName: "Jl. Koridor Tempeh – Candipuro (Simulasi Laporan Awal Abu Vulkanik)",
      category: "volcanic_ash_thick",
      severity: "medium",
      coordinate: { lat: -8.19621, lng: 113.14303 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Jawa Timur] Laporan awal jalan licin akibat hujan abu tipis pada koridor tengah menuju RSUD dr. Haryoto Lumajang. Menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Lumajang",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: "volcano-SMR",
        nearestHazardTitle: "Gunung Semeru",
        distanceKm: 25.8,
        note: "Berstatus Pending — ditampilkan sebagai peringatan awal.",
      },
      auditTrail: [],
    },
    {
      id: "rep-sample-bandung-001",
      roadName: "Jl. Dago Giri – Punclut (Simulasi Longsor Lereng Bandung Utara)",
      category: "landslide_debris",
      severity: "high",
      coordinate: { lat: -6.86075, lng: 107.63959 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - Jawa Barat] Material tanah longsor menutup badan jalan koridor timur Lembang menuju Bandung. Armada dialihkan lewat koridor Setiabudi/Cihideung.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Jawa Barat",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: null,
        nearestHazardTitle: "Zona Gerakan Tanah & Sesar Lembang",
        distanceKm: null,
        note: "Terkorelasi spasial dengan koridor rawan gerakan tanah Bandung Raya.",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi petugas posko Lembang (skenario uji Bandung Raya).",
        },
      ],
    },
    {
      id: "rep-sample-bandung-002",
      roadName: "Jl. Raya Setiabudi – Ledeng (Simulasi Laporan Awal Retakan Jalan)",
      category: "structural_crack",
      severity: "medium",
      coordinate: { lat: -6.85114, lng: 107.59676 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Jawa Barat] Laporan awal retakan bahu jalan pascahujan lebat di koridor utama Lembang – RSHS Bandung. Menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Jawa Barat",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: null,
        nearestHazardTitle: "Zona Gerakan Tanah & Sesar Lembang",
        distanceKm: null,
        note: "Berstatus Pending — ditampilkan sebagai peringatan awal.",
      },
      auditTrail: [],
    },
    {
      id: "rep-sample-marapi-001",
      roadName: "Jl. Koridor Timur Baso – Bukittinggi (Simulasi Hambatan G. Marapi)",
      category: "volcanic_ash_thick",
      severity: "high",
      coordinate: { lat: -0.30127, lng: 100.42045 },
      affectedRadiusM: 350,
      description:
        "[Data Skenario Uji - Sumatera Barat] Hujan abu dan material lahar menutup segmen jalur timur lereng Marapi menuju Bukittinggi. Gunakan jalur barat/utama.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Agam",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: "volcano-MAR",
        nearestHazardTitle: "Gunung Marapi",
        distanceKm: 11.4,
        note: "Terkorelasi spasial dengan koridor evakuasi G. Marapi (Sumatera Barat).",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi petugas posko Sungai Pua (skenario uji G. Marapi).",
        },
      ],
    },
    {
      id: "rep-sample-marapi-002",
      roadName: "Jl. Sungai Pua – Bukittinggi (Simulasi Laporan Awal Material Lahar)",
      category: "flooded_lahar",
      severity: "medium",
      coordinate: { lat: -0.33291, lng: 100.38823 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Sumatera Barat] Laporan awal genangan lumpur vulkanik di bahu jalan akses RSUD Dr. Achmad Mochtar. Menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Agam",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Pending",
      magmaContext: {
        nearestHazardId: "volcano-MAR",
        nearestHazardTitle: "Gunung Marapi",
        distanceKm: 10.2,
        note: "Berstatus Pending — ditampilkan sebagai peringatan awal.",
      },
      auditTrail: [],
    },
    {
      id: "rep-sample-002",
      roadName: "Jl. Koridor Timur Padang – By Pass (Simulasi Hambatan Gempa & Longsor)",
      category: "landslide_debris",
      severity: "critical",
      coordinate: { lat: -0.94546, lng: 100.40029 },
      affectedRadiusM: 300,
      description:
        "[Data Skenario Uji - Padang, Sumbar] Material reruntuhan/longsoran menutup koridor timur akses menuju By Pass Padang. Armada evakuasi dialihkan lewat koridor barat/tengah.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Kota Padang",
      },
      reportedAt,
      expiresAt: in24h,
      status: "Verified",
      magmaContext: {
        nearestHazardId: null,
        nearestHazardTitle: "Zona Multi-Bahaya Gempa, Tsunami & Longsor Padang",
        distanceKm: null,
        note: "Skenario uji hambatan terverifikasi pada koridor evakuasi Kota Padang.",
      },
      auditTrail: [
        {
          at: reportedAt,
          actorId: "usr-verifier-01",
          actorName: "Koordinator Verifikasi Pusdalops",
          actorAgency: "Pusdalops BPBD",
          fromStatus: "Pending",
          toStatus: "Verified",
          note: "Dikonfirmasi petugas pos pantau jalur evakuasi Padang.",
        },
      ],
    },
    {
      id: "rep-sample-003",
      roadName: "Jl. Khatib Sulaiman – Pantai Padang (Simulasi Pembatasan Koridor Pesisir)",
      category: "road_closed",
      severity: "high",
      coordinate: { lat: -0.93898, lng: 100.38529 },
      affectedRadiusM: 250,
      description:
        "[Data Skenario Uji - Padang, Sumbar] Laporan awal kepadatan & pengalihan arus menjauhi pesisir menuju zona elevasi aman By Pass. Menunggu verifikasi Pusdalops.",
      reportedBy: {
        id: "usr-officer-01",
        name: "Petugas Lapangan Tanggap Darurat",
        agency: "Tim Reaksi Cepat BPBD Kota Padang",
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
