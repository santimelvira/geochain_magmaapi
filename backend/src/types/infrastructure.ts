import type { BoundingBox, Coordinate } from "./common";

export type FacilityCategory =
  | "hospital"
  | "clinic"
  | "school"
  | "shelter"
  | "fire_station"
  | "sar_post"
  | "police"
  | "logistics_hub";

export interface PublicFacility {
  id: string;
  osmId?: string;
  name: string;
  category: FacilityCategory;
  coordinate: Coordinate;
  address?: string | null;
  source: "OpenStreetMap (Overpass)" | "Data Sampel Area Studi";
  /** Menjelaskan asal data secara eksplisit agar fallback tidak dianggap terverifikasi lapangan */
  dataOrigin?: "osm_live" | "local_fallback";
  isVerifiedLocation?: boolean;
  nearestHazardKm?: number | null;
  nearestHazardTitle?: string | null;
  /**
   * Analisis paparan pendukung keputusan (BUKAN status resmi PVMBG).
   * "unknown" jika belum dievaluasi.
   */
  exposureLevel: "high_proximity" | "watch" | "clear" | "unknown";
}

export interface StudyAreaPreset {
  id: string;
  name: string;
  province: string;
  description: string;
  center: Coordinate;
  zoom: number;
  bbox: BoundingBox;
  defaultOrigin: {
    name: string;
    coordinate: Coordinate;
  };
  defaultDestination: {
    name: string;
    coordinate: Coordinate;
  };
}

export interface OsmFacilitiesPayload {
  studyAreaId: string;
  bbox: BoundingBox;
  facilities: PublicFacility[];
  fetchedAt: string;
  source: "OpenStreetMap (Overpass)" | "Fallback Lokal (Overpass Tidak Tersedia)";
  isFallback: boolean;
}
