import type { Coordinate } from "./common";

/** Raw shape: GET /api/v2/volcano/list */
export interface MagmaVolcanoRaw {
  ga_code: string;
  smithsonian_id?: number | null;
  ga_nama_gapi: string;
  ga_kab_gapi: string;
  ga_prov_gapi: string;
  ga_koter_gapi?: string | null;
  ga_elev_gapi: number;
  ga_lon_gapi: number;
  ga_lat_gapi: number;
  ga_status: number; // 1=Normal, 2=Waspada, 3=Siaga, 4=Awas
  has_vona?: boolean;
  url?: string;
  since?: {
    date?: string;
    timezone?: string;
  } | null;
}

/** Raw shape: GET /api/v2/volcano/list/status */
export interface MagmaVolcanoStatusGroup {
  level: number;
  status: string;
  jumlah: number;
  daftar_gunungapi: string[];
}

/** Raw shape: GET /api/v2/volcano/ven */
export interface MagmaVenRaw {
  id: string;
  code_ga: string;
  nama_gunung_api: string;
  latitude: number;
  longitude: number;
  elevation?: number | null;
  local_date?: string;
  local_time?: string;
  local_datetime?: string;
  time_zone?: string;
  iso_datetime?: string;
  foto?: string | null;
  tingkat_aktivitas: string;
  rekomendasi?: string | null;
  deskripsi?: string | null;
  pelapor?: string | null;
}

/** Raw shape: GET /api/v2/volcano/vona */
export interface MagmaVonaRaw {
  uuid: string;
  noticenumber: string;
  issued: string;
  issued_utc?: string;
  code_id: string;
  volcano: string;
  cu_code: string;
  prev_code?: string;
  location?: string;
  vas?: string;
  vch_summit?: number | null;
  vch_asl?: number | null;
  remarks?: string | null;
}

/** Raw shape: GET /api/v2/earthquake-tsunami */
export interface MagmaEarthquakeRaw {
  id: string;
  judul: string;
  deskripsi?: string | null;
  rekomendasi?: string | null;
  latitude: number | string;
  longitude: number | string;
  magnitude?: number | string | null;
  kedalaman?: number | string | null;
  intensitas?: string | null;
  berpotensi_tsunami?: boolean | string | null;
  kota_terdekat?: string | null;
  lokasi?: string | null;
  local_datetime?: string | null;
  date?: string | null;
  time_zone?: string | null;
  url?: string | null;
}

/** Raw shape: GET /api/v2/ground-movement */
export interface MagmaGroundMovementRaw {
  id: string;
  judul: string;
  pelapor?: string | null;
  local_datetime?: string | null;
  updated_at?: string | null;
  time_zone?: string | null;
  iso_datetime?: string | null;
  latitude: number | string;
  longitude: number | string;
  provinsi?: string | null;
  kabupaten_kota?: string | null;
  kecamatan?: string | null;
  kelurahan?: string | null;
  deskripsi?: string | null;
  kerentanan?: string | null;
  rekomendasi?: string | null;
  url?: string | null;
}

/**
 * Raw shape: GET /api/public/geohazard/my-location?lat=&lng=
 * Mencakup ke-4 bencana geologi resmi PVMBG: Gunung Api, Gerakan Tanah (Longsor), Gempa Bumi, dan Tsunami.
 */
export interface MagmaLocationAwareness {
  provinsi: string | null;
  kab_kota: string | null;
  volcano: {
    id?: number;
    namobj?: string;
    remark?: string;
    indga?: number;
  } | null;
  volcano_advisory: {
    namobj?: string;
    remark?: string;
    indga?: number;
  } | null;
  ground_movement: {
    id?: number;
    unsur?: string;
    keterangan?: string;
    wilayah?: string;
    zona?: string;
  } | null;
  earthquake: {
    kelas?: string;
    namobj?: string;
    krbid?: string;
  } | null;
  tsunami: {
    id?: number;
    unsur?: string;
    level?: string;
    keterangan?: string;
    desc?: string;
    wilayah?: string;
    tahun?: number | string;
  } | null;
}

export type HazardCategory =
  | "volcano"
  | "eruption"
  | "earthquake"
  | "tsunami"
  | "ground_movement";

export type LandslideVulnerabilityLevel =
  | "tinggi"
  | "menengah"
  | "rendah"
  | "sangat_rendah";

/**
 * Kontrak domain terpadu untuk keempat bencana geologi (Gunung Api, Gempa Bumi, Tsunami, Gerakan Tanah/Longsor).
 * Status resmi MAGMA selalu disimpan apa adanya (verbatim) dan tidak boleh diubah/diprakirakan.
 */
export interface NormalizedHazardEvent {
  id: string;
  category: HazardCategory;
  title: string;
  region: string;
  coordinate: Coordinate;
  officialStatus: string;
  officialLevel: number | null;
  publishedAt: string | null;
  summary: string;
  officialRecommendation: string | null;
  sourceUrl: string | null;
  metadata: {
    volcanoCode?: string;
    elevationM?: number | null;
    hasVona?: boolean;
    magnitude?: number | null;
    depthKm?: number | null;
    tsunamiPotential?: string | null;
    hasTsunamiPotential?: boolean;
    vulnerability?: string | null;
    landslideLevel?: LandslideVulnerabilityLevel | null;
    recommendedRadiusKm?: number | null;
  };
}

export interface HazardFeedPayload {
  volcanoes: NormalizedHazardEvent[];
  eruptions: NormalizedHazardEvent[];
  earthquakes: NormalizedHazardEvent[];
  groundMovements: NormalizedHazardEvent[];
  statusSummary: MagmaVolcanoStatusGroup[];
  failedFeeds?: string[];
}
