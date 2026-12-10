export interface Coordinate {
  lat: number;
  lng: number;
}

export interface BoundingBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

/**
 * Wajib hadir pada setiap respons & tampilan data kebencanaan (Bagian 8 Peraturan).
 */
export interface DataAttribution {
  source: "MAGMA Indonesia, PVMBG";
  officialPortalUrl: string;
  disclaimer: string;
  publishedAt: string | null;
  fetchedAt: string;
  expiresAt: string;
  isStale: boolean;
  isFromCache: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  attribution?: DataAttribution;
  error?: string;
}

export type UserRole = "officer" | "verifier";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  agency: string;
}
