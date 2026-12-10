import type { Report, ReportInput, ReportStatus } from "./report-schema";

type Stored = Report & { updatedAt: string };

const NEXT: Record<ReportStatus, ReportStatus[]> = {
  New: ["Reviewed", "Rejected"],
  Reviewed: ["Verified", "Rejected"],
  Verified: ["Expired"],
  Rejected: [],
  Expired: [],
};

// Sementara di memori: hilang saat server restart
const g = globalThis as unknown as { reports?: Map<string, Stored> };
const store = (g.reports ??= new Map());

// Laporan Verified kedaluwarsa setelah 24 jam
function expire(r: Stored) {
  if (r.status === "Verified" && Date.now() - Date.parse(r.updatedAt) > 86_400_000) r.status = "Expired";
  return r;
}

export const listReports = () =>
  [...store.values()].map(expire).sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));

export function addReport(input: ReportInput) {
  const now = new Date().toISOString();
  const r: Stored = { ...input, id: crypto.randomUUID(), status: "New", reportedAt: now, updatedAt: now };
  store.set(r.id, r);
  return r;
}

export function setStatus(id: string, status: ReportStatus) {
  const r = store.get(id);
  if (!r) return "not_found" as const;
  if (!NEXT[expire(r).status].includes(status)) return "invalid" as const;
  r.status = status;
  r.updatedAt = new Date().toISOString();
  return r;
}