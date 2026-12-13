import type {
  Coordinate,
  RoadConditionReport,
  RoadReportCategory,
  VerificationStatus,
} from "../../types";
import { haversineDistanceKm } from "./spatial";

/**
 * Aturan transisi status laporan kondisi jalan (State Machine GeoTrust):
 * - Pending (baru masuk) -> Needs Confirmation (Reviewed), Verified, Rejected, atau Expired.
 * - Needs Confirmation -> Verified, Rejected, atau Expired.
 * - Verified -> Needs Confirmation (tinjau ulang), Expired (gangguan selesai/lewat waktu), atau Rejected.
 * - Rejected -> hanya dapat dibuka kembali ke Needs Confirmation untuk pemeriksaan ulang (tidak boleh lompat langsung ke Verified).
 * - Expired -> terminal (harus mengirim laporan baru dengan kondisi & waktu terkini).
 */
export const ALLOWED_VERIFICATION_TRANSITIONS: Record<
  VerificationStatus,
  readonly VerificationStatus[]
> = {
  Pending: ["Needs Confirmation", "Verified", "Rejected", "Expired"],
  "Needs Confirmation": ["Verified", "Rejected", "Expired"],
  Verified: ["Needs Confirmation", "Expired", "Rejected"],
  Rejected: ["Needs Confirmation"],
  Expired: [],
};

export interface TransitionCheckResult {
  allowed: boolean;
  reason?: string;
}

export function isReportExpiredByTime(expiresAt: string, nowMs = Date.now()): boolean {
  const parsed = Date.parse(expiresAt);
  if (!Number.isFinite(parsed)) return true;
  return parsed <= nowMs;
}

export function validateVerificationTransition(
  currentStatus: VerificationStatus,
  nextStatus: VerificationStatus,
  expiresAt: string,
  nowMs = Date.now()
): TransitionCheckResult {
  if (currentStatus === nextStatus) {
    return {
      allowed: false,
      reason: `Laporan sudah berada pada status "${currentStatus}".`,
    };
  }

  if (isReportExpiredByTime(expiresAt, nowMs) && nextStatus !== "Expired") {
    return {
      allowed: false,
      reason:
        "Laporan telah melewati batas masa berlaku (Expired) dan tidak dapat diaktifkan kembali. Buat laporan lapangan baru.",
    };
  }

  const permitted = ALLOWED_VERIFICATION_TRANSITIONS[currentStatus] ?? [];
  if (!permitted.includes(nextStatus)) {
    return {
      allowed: false,
      reason: `Perpindahan status dari "${currentStatus}" ke "${nextStatus}" tidak diizinkan oleh aturan verifikasi.`,
    };
  }

  return { allowed: true };
}

/**
 * Mendeteksi laporan aktif lain yang berdekatan secara spasial (default <= 0.25 km)
 * dalam jendela waktu tertentu (default 6 jam) untuk membantu verifikator mengenali
 * duplikasi atau penguatan bukti (corroboration) dari beberapa petugas.
 */
export function findNearbyActiveReports(
  coordinate: Coordinate,
  category: RoadReportCategory,
  existingReports: RoadConditionReport[],
  options: { radiusKm?: number; windowHours?: number; nowMs?: number } = {}
): Array<{ report: RoadConditionReport; distanceKm: number; sameCategory: boolean }> {
  const radiusKm = options.radiusKm ?? 0.25;
  const windowMs = (options.windowHours ?? 6) * 3600 * 1000;
  const nowMs = options.nowMs ?? Date.now();

  const matches: Array<{
    report: RoadConditionReport;
    distanceKm: number;
    sameCategory: boolean;
  }> = [];

  for (const rep of existingReports) {
    if (rep.status === "Rejected" || rep.status === "Expired") continue;
    if (isReportExpiredByTime(rep.expiresAt, nowMs)) continue;

    const ageMs = nowMs - Date.parse(rep.reportedAt);
    if (Number.isFinite(ageMs) && ageMs > windowMs) continue;

    const distKm = haversineDistanceKm(coordinate, rep.coordinate);
    if (distKm <= radiusKm) {
      matches.push({
        report: rep,
        distanceKm: distKm,
        sameCategory: rep.category === category,
      });
    }
  }

  return matches.sort((a, b) => a.distanceKm - b.distanceKm);
}
