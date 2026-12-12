import type { Coordinate } from "./common";

export type EmergencyMissionType = "evacuation" | "logistics_delivery" | "medical_ambulance";

export type RouteVisualStatus =
  | "recommended_fastest"
  | "alternative_clear"
  | "affected_damaged";

export interface RouteRequestInput {
  origin: Coordinate;
  destination: Coordinate;
  originLabel?: string;
  destinationLabel?: string;
  missionType: EmergencyMissionType;
  avoidVerifiedClosures: boolean;
}

export type RouteImpactLevel = "low" | "moderate" | "high";

export interface RouteElevationProfile {
  minElevationM: number;
  maxElevationM: number;
  maxSlopePercent: number;
  steepSegmentCount: number;
  sampledPoints: number;
  source: string;
}

export interface RouteHazardWarning {
  sourceType: "magma_proximity" | "verified_closure" | "unverified_report" | "terrain_slope";
  refId: string;
  title: string;
  distanceKm: number;
  severity: "info" | "warning" | "critical";
  explanation: string;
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
  impactLevel?: RouteImpactLevel;
  elevationProfile?: RouteElevationProfile | null;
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
