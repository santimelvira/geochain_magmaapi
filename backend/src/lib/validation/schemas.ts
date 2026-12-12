import { z } from "zod";

/** Rentang koordinat resmi wilayah Indonesia (sesuai dokumentasi MAGMA my-location) */
export const indonesiaCoordinateSchema = z.object({
  lat: z.number().min(-11.5, "Latitude di luar Indonesia").max(6.5, "Latitude di luar Indonesia"),
  lng: z.number().min(94.5, "Longitude di luar Indonesia").max(141.5, "Longitude di luar Indonesia"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(8, "Kata sandi minimal 8 karakter").max(128),
});

export const createRoadReportSchema = z.object({
  roadName: z.string().trim().min(3, "Nama ruas jalan minimal 3 karakter").max(140),
  category: z.enum([
    "road_closed",
    "landslide_debris",
    "bridge_damaged",
    "volcanic_ash_thick",
    "flooded_lahar",
    "structural_crack",
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  coordinate: indonesiaCoordinateSchema,
  affectedRadiusM: z.number().int().min(50).max(5000).default(250),
  description: z.string().trim().min(10, "Deskripsi kondisi jalan minimal 10 karakter").max(1000),
  validHours: z.number().int().min(1).max(72).default(12),
});

export const verifyRoadReportSchema = z.object({
  reportId: z.string().trim().min(3).max(80),
  toStatus: z.enum(["Pending", "Needs Confirmation", "Verified", "Rejected", "Expired"]),
  note: z.string().trim().min(3, "Catatan verifikasi wajib diisi").max(500),
});

export const routeRequestSchema = z.object({
  origin: indonesiaCoordinateSchema,
  destination: indonesiaCoordinateSchema,
  originLabel: z.string().trim().max(120).optional(),
  destinationLabel: z.string().trim().max(120).optional(),
  missionType: z.enum(["evacuation", "logistics_delivery", "medical_ambulance"]).default("evacuation"),
  avoidVerifiedClosures: z.boolean().default(true),
});

export const locationLookupSchema = z.object({
  lat: z.coerce.number().min(-11.5).max(6.5),
  lng: z.coerce.number().min(94.5).max(141.5),
});

export const osmQuerySchema = z.object({
  studyAreaId: z.string().trim().min(2).max(64).default("merapi-diy-jateng"),
});

export const createAidDispatchSchema = z.object({
  affectedArea: z.string().trim().min(3, "Nama desa/wilayah terdampak minimal 3 karakter").max(160),
  hazardTitle: z.string().trim().min(3, "Nama kejadian minimal 3 karakter").max(160),
  hazardCategory: z.enum(["volcano", "eruption", "earthquake", "tsunami", "ground_movement"]),
  coordinate: indonesiaCoordinateSchema,
  priority: z.enum(["Extreme", "Severe", "Moderate"]).default("Severe"),
  agencyCode: z.enum(["bpbd", "dinkes", "dinsos", "pupr", "basarnas", "dishub"]),
  aidPackage: z.string().trim().min(5, "Deskripsi paket bantuan minimal 5 karakter").max(300),
  recommendedAction: z.string().trim().min(5, "Instruksi tindakan minimal 5 karakter").max(400),
});

export const updateAidDispatchStatusSchema = z.object({
  toStatus: z.enum(["Notified", "Acknowledged", "En Route", "Delivered", "Cancelled"]),
  note: z.string().trim().min(3, "Catatan progres wajib diisi").max(400),
});
