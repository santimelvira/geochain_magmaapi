import type { StudyAreaPreset } from "../types";

export const MAGMA_ATTRIBUTION_SOURCE = "MAGMA Indonesia, PVMBG" as const;

export const MAGMA_OFFICIAL_URL = "https://magma.esdm.go.id" as const;

export const MAGMA_DISCLAIMER =
  "Aplikasi GEOCHAIN bukan merupakan kanal peringatan resmi PVMBG. Seluruh status dan tingkat aktivitas kebencanaan geologi merujuk pada data resmi MAGMA Indonesia, PVMBG. Rekomendasi paparan dan rute merupakan dukungan keputusan, bukan jaminan keamanan rute dan bukan pengganti arahan petugas di lapangan." as const;

export const VOLCANO_LEVEL_MAP: Record<
  number,
  { label: string; shortLabel: string; color: string; badgeClass: string }
> = {
  1: {
    label: "Level I (Normal)",
    shortLabel: "Normal",
    color: "#16a34a",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
  2: {
    label: "Level II (Waspada)",
    shortLabel: "Waspada",
    color: "#ca8a04",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
  },
  3: {
    label: "Level III (Siaga)",
    shortLabel: "Siaga",
    color: "#ea580c",
    badgeClass: "bg-orange-100 text-orange-900 border-orange-300",
  },
  4: {
    label: "Level IV (Awas)",
    shortLabel: "Awas",
    color: "#dc2626",
    badgeClass: "bg-red-100 text-red-900 border-red-300",
  },
};

export const KRB_VOLCANO_ZONES = [
  {
    zone: "KRB III",
    level: "Kerawanan Sangat Tinggi",
    color: "#dc2626",
    hazards: "Aliran awan panas, aliran lava, guguran batu, lontaran batu pijar, dan gas beracun.",
    roadImpact: "Akses jalan berpotensi terputus total; hanya untuk evakuasi mendesak sesuai arahan PVMBG/BPBD.",
  },
  {
    zone: "KRB II",
    level: "Kerawanan Tinggi",
    color: "#ea580c",
    hazards: "Potensi aliran awan panas, aliran lahar, lontaran batu, dan hujan abu lebat.",
    roadImpact: "Koridor jalan berpotensi terganggu jarak pandang dan material vulkanik; siapkan rute alternatif.",
  },
  {
    zone: "KRB I",
    level: "Kerawanan Menengah",
    color: "#ca8a04",
    hazards: "Potensi aliran lahar pada lembah sungai berhulu puncak serta hujan abu vulkanik.",
    roadImpact: "Jembatan dan jalan yang melintasi aliran sungai berhulu gunung api perlu diwaspadai saat hujan.",
  },
] as const;

/**
 * 6 Area Studi Multi-Bahaya di Indonesia (default: Flores Timur NTT,
 * dilengkapi Semeru Jawa Timur, Merapi DIY/Jateng, Bandung Raya, Marapi & Padang Sumbar).
 */
export const STUDY_AREA_PRESETS: StudyAreaPreset[] = [
  {
    id: "lewotobi-florestimur-ntt",
    name: "Kawasan Lewotobi - Larantuka (Flores Timur, NTT)",
    province: "Nusa Tenggara Timur",
    description:
      "Koridor evakuasi dan distribusi bantuan sekitar Gunung Lewotobi Laki-laki (Wulanggitang/Boru) menuju RSUD dr. Hendrikus Fernandez Larantuka dan fasilitas publik OpenStreetMap NTT.",
    center: { lat: -8.46, lng: 122.84 },
    zoom: 11,
    bbox: { south: -8.75, west: 122.15, north: -8.20, east: 123.05 },
    defaultOrigin: {
      name: "Puskesmas Boru / Posko Wulanggitang (Lereng G. Lewotobi)",
      coordinate: { lat: -8.52631, lng: 122.70787 },
    },
    defaultDestination: {
      name: "RSUD dr. Hendrikus Fernandez Larantuka",
      coordinate: { lat: -8.31571, lng: 123.01511 },
    },
  },
  {
    id: "semeru-lumajang",
    name: "Jawa Timur: Kawasan Semeru (Lumajang - Malang)",
    province: "Jawa Timur",
    description:
      "Area uji spesifik Jawa Timur: koridor evakuasi dan distribusi logistik Pronojiwo, Candipuro, dan Pasirian menuju RS rujukan Lumajang.",
    center: { lat: -8.16, lng: 113.06 },
    zoom: 11,
    bbox: { south: -8.32, west: 112.82, north: -8.02, east: 113.28 },
    defaultOrigin: {
      name: "Posko Candipuro (Lumajang)",
      coordinate: { lat: -8.1986, lng: 113.0472 },
    },
    defaultDestination: {
      name: "RSUD dr. Haryoto Lumajang",
      coordinate: { lat: -8.1332, lng: 113.2248 },
    },
  },
  {
    id: "merapi-diy-jateng",
    name: "Kawasan Merapi (Sleman - Magelang - Klaten)",
    province: "DI Yogyakarta & Jawa Tengah",
    description:
      "Koridor evakuasi dan distribusi logistik lereng selatan-barat Gunung Merapi menuju RS rujukan & posko utama.",
    center: { lat: -7.62, lng: 110.42 },
    zoom: 11,
    bbox: { south: -7.82, west: 110.22, north: -7.45, east: 110.62 },
    defaultOrigin: {
      name: "Posko BPBD Sleman / Pakem",
      coordinate: { lat: -7.6647, lng: 110.4184 },
    },
    defaultDestination: {
      name: "RSUD Sleman (Rujukan Evakuasi)",
      coordinate: { lat: -7.6869, lng: 110.3418 },
    },
  },
  {
    id: "bandung-raya",
    name: "Bandung Raya (Lembang - Bandung Barat)",
    province: "Jawa Barat",
    description:
      "Koridor kesiapsiagaan aktivitas Gunung Tangkuban Parahu, Sesar Lembang, dan rawan gerakan tanah.",
    center: { lat: -6.84, lng: 107.61 },
    zoom: 11,
    bbox: { south: -7.02, west: 107.42, north: -6.68, east: 107.82 },
    defaultOrigin: {
      name: "Posko Siaga Lembang",
      coordinate: { lat: -6.8117, lng: 107.6177 },
    },
    defaultDestination: {
      name: "RSUP Dr. Hasan Sadikin Bandung",
      coordinate: { lat: -6.8979, lng: 107.5988 },
    },
  },
  {
    id: "marapi-sumbar",
    name: "Kawasan Marapi (Agam - Tanah Datar - Bukittinggi)",
    province: "Sumatera Barat",
    description:
      "Koridor evakuasi dan distribusi logistik lereng Gunung Marapi menuju fasilitas kesehatan rujukan Bukittinggi & Padang Panjang.",
    center: { lat: -0.381, lng: 100.473 },
    zoom: 11,
    bbox: { south: -0.55, west: 100.30, north: -0.22, east: 100.65 },
    defaultOrigin: {
      name: "Posko Siaga Sungai Pua (Agam)",
      coordinate: { lat: -0.3552, lng: 100.4228 },
    },
    defaultDestination: {
      name: "RSUD Dr. Achmad Mochtar Bukittinggi",
      coordinate: { lat: -0.3008, lng: 100.3717 },
    },
  },
  {
    id: "padang-tsunami-longsor",
    name: "Pesisir Padang - Sitinjau Lauik (Tsunami, Gempa & Longsor)",
    province: "Sumatera Barat",
    description:
      "Koridor multi-bahaya evakuasi tsunami pesisir Kota Padang menuju zona tinggi By Pass serta akses logistik perbukitan rawan tanah longsor.",
    center: { lat: -0.945, lng: 100.395 },
    zoom: 12,
    bbox: { south: -1.06, west: 100.31, north: -0.82, east: 100.56 },
    defaultOrigin: {
      name: "Titik Evakuasi Pesisir Pantai Padang",
      coordinate: { lat: -0.9471, lng: 100.3543 },
    },
    defaultDestination: {
      name: "RSUD dr. Rasidin Padang (Zona Elevasi Aman By Pass)",
      coordinate: { lat: -0.8977, lng: 100.3982 },
    },
  },
];

export const ROAD_CATEGORY_LABELS: Record<string, string> = {
  road_closed: "Jalan Ditutup Total",
  landslide_debris: "Tertutup Material Longsor",
  bridge_damaged: "Jembatan Rusak / Putus",
  volcanic_ash_thick: "Timbunan Abu Vulkanik Tebal",
  flooded_lahar: "Aliran Lahar / Banjir Bandang",
  structural_crack: "Retakan / Amblesan Badan Jalan",
};
