import type { Coordinate } from "./common";

export type RoadReportCategory =
  | "road_closed"
  | "landslide_debris"
  | "bridge_damaged"
  | "volcanic_ash_thick"
  | "flooded_lahar"
  | "structural_crack";

export type RoadReportSeverity = "low" | "medium" | "high" | "critical";

export type VerificationStatus =
  | "Pending"
  | "Needs Confirmation"
  | "Verified"
  | "Rejected"
  | "Expired";

export interface VerificationAuditEntry {
  at: string;
  actorId: string;
  actorName: string;
  actorAgency: string;
  fromStatus: VerificationStatus;
  toStatus: VerificationStatus;
  note: string;
}

/**
 * Laporan kondisi akses jalan khusus oleh petugas/relawan terautentikasi.
 * Hanya status "Verified" yang boleh dipertimbangkan untuk penghindaran rute (GeoRoute).
 */
export interface RoadConditionReport {
  id: string;
  roadName: string;
  category: RoadReportCategory;
  severity: RoadReportSeverity;
  coordinate: Coordinate;
  /** Radius hambatan terverifikasi (meter) untuk membentuk avoid-polygon */
  affectedRadiusM: number;
  description: string;
  reportedBy: {
    id: string;
    name: string;
    agency: string;
  };
  reportedAt: string;
  expiresAt: string;
  status: VerificationStatus;
  /** Hasil korelasi spasial terhadap data MAGMA terdekat (konteks verifikator) */
  magmaContext?: {
    nearestHazardId: string | null;
    nearestHazardTitle: string | null;
    distanceKm: number | null;
    note: string;
  };
  auditTrail: VerificationAuditEntry[];
}
