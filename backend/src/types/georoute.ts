import type { Coordinate } from "./common";

export type EmergencyMissionType = "evacuation" | "logistics_delivery" | "medical_ambulance";

export type RouteVisualStatus =
  | "recommended_fastest"
  | "alternative_clear"
  | "affected_damaged";

export type RouteImpactLevel = "rendah" | "sedang" | "tinggi";

export interface RouteRequestInput {
  origin: Coordinate;
  destination: Coordinate;
  originLabel?: string;
  destinationLabel?: string;
  missionType: EmergencyMissionType;
  avoidVerifiedClosures: boolean;
}

export interface RouteHazardWarning {
  sourceType:
    | "magma_proximity"
    | "verified_closure"
    | "unverified_report"
    | "terrain_steep_slope";
  refId: string;
  title: string;
  distanceKm: number;
  severity: "info" | "warning" | "critical";
  /** True untuk warning otomatis (bahaya MAGMA / lereng DEM), false untuk kerusakan terkonfirmasi */
  isAutomaticWarning?: boolean;
  explanation: string;
}

export interface RouteTerrainPoint {
  lat: number;
  lng: number;
  elevationM: number;
  slopePct: number;
  classification: "curam" | "sangat_curam";
}

export interface RouteTerrainProfile {
  available: boolean;
  minElevationM: number | null;
  maxElevationM: number | null;
  elevationGainM: number | null;
  maxSlopePct: number | null;
  steepSegmentCount: number;
  verySteepSegmentCount: number;
  source: string;
  steepPoints: RouteTerrainPoint[];
}

export interface RouteCandidate {
  id: string;
  label: string;
  routeStatus: RouteVisualStatus;
  isAlternative: boolean;
  provider: "OpenRouteService" | "OSRM (Open-Source)";
  distanceKm: number;
  durationMin: number;
  /** GeoJSON LineString coordinates: [lng, lat][] */
  geometry: [number, number][];
  avoidedClosureIds: string[];
  warnings: RouteHazardWarning[];
  /** Jumlah segmen/warning otomatis (bahaya & DEM) tanpa menunggu validasi manual */
  autoWarningCount?: number;
  /** Jumlah laporan kerusakan jalan yang sudah dikonfirmasi Verified */
  confirmedDamageCount?: number;
  /** Jenis potensi bahaya yang terdeteksi sepanjang koridor */
  detectedHazardTypes?: string[];
  /** Tingkat potensi dampak gabungan */
  impactLevel?: RouteImpactLevel;
  /** Alasan sistem merekomendasikan atau menandai rute ini */
  recommendationReason?: string;
  /** Profil elevasi dan kemiringan lereng berbasis DEM */
  terrainProfile?: RouteTerrainProfile;
  /** Penjelasan transparan; tidak pernah mengklaim "100% aman" */
  advisorySummary: string;
}

export interface RoutePlanResponse {
  missionType: EmergencyMissionType;
  origin: Coordinate;
  destination: Coordinate;
  generatedAt: string;
  verifiedClosuresConsidered: number;
  unverifiedReportsNoted: number;
  routes: RouteCandidate[];
  limitations: string[];
}
