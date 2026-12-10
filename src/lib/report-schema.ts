import { z } from "zod";

export const CATEGORIES = [
  "Normal",
  "Damaged Road",
  "Road Blocked",
  "Restricted Access",
  "Potential Landslide Obstruction",
] as const;

export const STATUSES = ["New", "Reviewed", "Verified", "Rejected", "Expired"] as const;

// Data yang dikirim dari formulir
export const reportInputSchema = z.object({
  reporterName: z.string().trim().min(1).max(100),
  agency: z.string().trim().min(1).max(100),
  category: z.enum(CATEGORIES),
  roadName: z.string().trim().max(200).optional(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  description: z.string().trim().min(1).max(2000),
});

export type ReportInput = z.infer<typeof reportInputSchema>;
export type ReportStatus = (typeof STATUSES)[number];

// Data yang disimpan dan dikembalikan API
export type Report = ReportInput & {
  id: string;
  status: ReportStatus;
  reportedAt: string;
};