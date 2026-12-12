import { Pool } from "pg";
import type { AidDispatchOrder, RoadConditionReport } from "../../types";

export interface DbCachedRecord<T> {
  value: T;
  fetchedAt: string;
  expiresAt: string;
}

const globalForPg = globalThis as unknown as {
  __geochainPgPool?: Pool;
  __geochainDbUnavailableUntil?: number;
};

const DB_COOLDOWN_MS = 30_000;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isDatabaseAvailable(): boolean {
  if (!isDatabaseConfigured()) return false;
  const until = globalForPg.__geochainDbUnavailableUntil ?? 0;
  return Date.now() >= until;
}

export function markDatabaseUnavailable(err: unknown): void {
  const now = Date.now();
  const prevUntil = globalForPg.__geochainDbUnavailableUntil ?? 0;
  globalForPg.__geochainDbUnavailableUntil = now + DB_COOLDOWN_MS;
  if (now >= prevUntil) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(
      `[geochain-backend] PostgreSQL sementara tidak dapat dijangkau (${msg}). Beralih otomatis ke penyimpanan lokal selama 30 detik.`
    );
  }
}

function getPool(): Pool {
  if (globalForPg.__geochainPgPool) {
    return globalForPg.__geochainPgPool;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL belum dikonfigurasi.");
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 15_000,
    connectionTimeoutMillis: 4_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  pool.on("error", (err) => {
    markDatabaseUnavailable(err);
  });

  globalForPg.__geochainPgPool = pool;
  return pool;
}

// ============================================================================
// KV CACHE PERSISTENCE (MAGMA Token & API Snapshots)
// ============================================================================

export async function dbReadCache<T>(key: string): Promise<DbCachedRecord<T> | null> {
  if (!isDatabaseConfigured()) return null;
  const pool = getPool();
  const res = await pool.query<{
    value_json: T;
    fetched_at: Date | string;
    expires_at: Date | string;
  }>(
    "SELECT value_json, fetched_at, expires_at FROM public.geochain_kv_cache WHERE key = $1 LIMIT 1",
    [key]
  );

  const row = res.rows[0];
  if (!row) return null;

  return {
    value: row.value_json,
    fetchedAt:
      row.fetched_at instanceof Date ? row.fetched_at.toISOString() : String(row.fetched_at),
    expiresAt:
      row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at),
  };
}

export async function dbWriteCache<T>(
  key: string,
  record: DbCachedRecord<T>
): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const pool = getPool();
  await pool.query(
    `INSERT INTO public.geochain_kv_cache (key, value_json, fetched_at, expires_at)
     VALUES ($1, $2::jsonb, $3::timestamptz, $4::timestamptz)
     ON CONFLICT (key) DO UPDATE SET
       value_json = EXCLUDED.value_json,
       fetched_at = EXCLUDED.fetched_at,
       expires_at = EXCLUDED.expires_at`,
    [key, JSON.stringify(record.value), record.fetchedAt, record.expiresAt]
  );
}

export async function dbDeleteCache(key: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const pool = getPool();
  await pool.query("DELETE FROM public.geochain_kv_cache WHERE key = $1", [key]);
}

// ============================================================================
// ROAD CONDITION REPORTS PERSISTENCE (GeoTrust)
// ============================================================================

interface RoadReportRow {
  id: string;
  road_name: string;
  category: RoadConditionReport["category"];
  severity: RoadConditionReport["severity"];
  lat: number;
  lng: number;
  affected_radius_m: number;
  description: string;
  reported_by: RoadConditionReport["reportedBy"];
  reported_at: Date | string;
  expires_at: Date | string;
  status: RoadConditionReport["status"];
  magma_context: RoadConditionReport["magmaContext"] | null;
  audit_trail: RoadConditionReport["auditTrail"];
}

function rowToReport(row: RoadReportRow): RoadConditionReport {
  return {
    id: row.id,
    roadName: row.road_name,
    category: row.category,
    severity: row.severity,
    coordinate: { lat: Number(row.lat), lng: Number(row.lng) },
    affectedRadiusM: Number(row.affected_radius_m),
    description: row.description,
    reportedBy: row.reported_by,
    reportedAt:
      row.reported_at instanceof Date ? row.reported_at.toISOString() : String(row.reported_at),
    expiresAt:
      row.expires_at instanceof Date ? row.expires_at.toISOString() : String(row.expires_at),
    status: row.status,
    magmaContext: row.magma_context ?? undefined,
    auditTrail: Array.isArray(row.audit_trail) ? row.audit_trail : [],
  };
}

export async function dbExpireOutdatedReports(nowIso: string): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const pool = getPool();
  await pool.query(
    `UPDATE public.geochain_road_reports
     SET status = 'Expired', updated_at = NOW()
     WHERE status IN ('Pending', 'Needs Confirmation', 'Verified')
       AND expires_at <= $1::timestamptz`,
    [nowIso]
  );
}

export async function dbListRoadReports(): Promise<RoadConditionReport[]> {
  const pool = getPool();
  const res = await pool.query<RoadReportRow>(
    `SELECT id, road_name, category, severity, lat, lng, affected_radius_m,
            description, reported_by, reported_at, expires_at, status,
            magma_context, audit_trail
     FROM public.geochain_road_reports
     ORDER BY reported_at DESC`
  );
  return res.rows.map(rowToReport);
}

export async function dbInsertRoadReport(report: RoadConditionReport): Promise<void> {
  const pool = getPool();
  await pool.query(
    `INSERT INTO public.geochain_road_reports (
       id, road_name, category, severity, lat, lng, affected_radius_m,
       description, reported_by, reported_at, expires_at, status,
       magma_context, audit_trail, updated_at
     ) VALUES (
       $1, $2, $3, $4, $5, $6, $7,
       $8, $9::jsonb, $10::timestamptz, $11::timestamptz, $12,
       $13::jsonb, $14::jsonb, NOW()
     )
     ON CONFLICT (id) DO NOTHING`,
    [
      report.id,
      report.roadName,
      report.category,
      report.severity,
      report.coordinate.lat,
      report.coordinate.lng,
      report.affectedRadiusM,
      report.description,
      JSON.stringify(report.reportedBy),
      report.reportedAt,
      report.expiresAt,
      report.status,
      report.magmaContext ? JSON.stringify(report.magmaContext) : null,
      JSON.stringify(report.auditTrail),
    ]
  );
}

export async function dbUpdateRoadReport(report: RoadConditionReport): Promise<void> {
  const pool = getPool();
  await pool.query(
    `UPDATE public.geochain_road_reports
     SET status = $2,
         audit_trail = $3::jsonb,
         updated_at = NOW()
     WHERE id = $1`,
    [report.id, report.status, JSON.stringify(report.auditTrail)]
  );
}

// ============================================================================
// AID DISPATCH & AGENCY NOTIFICATIONS PERSISTENCE
// ============================================================================

interface AidDispatchRow {
  id: string;
  dedupe_key: string;
  hazard_id: string;
  hazard_category: AidDispatchOrder["hazardCategory"];
  hazard_title: string;
  hazard_official_status: string;
  affected_area: string;
  lat: number;
  lng: number;
  priority: AidDispatchOrder["priority"];
  agency_code: AidDispatchOrder["agencyCode"];
  agency_name: string;
  aid_package: string;
  recommended_action: string;
  status: AidDispatchOrder["status"];
  auto_generated: boolean;
  notified_at: Date | string;
  updated_at: Date | string;
  webhook_delivered: boolean;
  audit_trail: AidDispatchOrder["auditTrail"];
}

function rowToDispatch(row: AidDispatchRow): AidDispatchOrder {
  return {
    id: row.id,
    dedupeKey: row.dedupe_key,
    hazardId: row.hazard_id,
    hazardCategory: row.hazard_category,
    hazardTitle: row.hazard_title,
    hazardOfficialStatus: row.hazard_official_status,
    affectedArea: row.affected_area,
    coordinate: { lat: Number(row.lat), lng: Number(row.lng) },
    priority: row.priority,
    agencyCode: row.agency_code,
    agencyName: row.agency_name,
    aidPackage: row.aid_package,
    recommendedAction: row.recommended_action,
    status: row.status,
    autoGenerated: Boolean(row.auto_generated),
    notifiedAt:
      row.notified_at instanceof Date ? row.notified_at.toISOString() : String(row.notified_at),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
    webhookDelivered: Boolean(row.webhook_delivered),
    auditTrail: Array.isArray(row.audit_trail) ? row.audit_trail : [],
  };
}

export async function dbListAidDispatches(): Promise<AidDispatchOrder[]> {
  const pool = getPool();
  const res = await pool.query<AidDispatchRow>(
    `SELECT id, dedupe_key, hazard_id, hazard_category, hazard_title, hazard_official_status,
            affected_area, lat, lng, priority, agency_code, agency_name, aid_package,
            recommended_action, status, auto_generated, notified_at, updated_at,
            webhook_delivered, audit_trail
     FROM public.geochain_aid_dispatches
     ORDER BY notified_at DESC`
  );
  return res.rows.map(rowToDispatch);
}

export async function dbInsertAidDispatch(order: AidDispatchOrder): Promise<boolean> {
  const pool = getPool();
  const res = await pool.query(
    `INSERT INTO public.geochain_aid_dispatches (
       id, dedupe_key, hazard_id, hazard_category, hazard_title, hazard_official_status,
       affected_area, lat, lng, priority, agency_code, agency_name, aid_package,
       recommended_action, status, auto_generated, notified_at, updated_at,
       webhook_delivered, audit_trail
     ) VALUES (
       $1, $2, $3, $4, $5, $6,
       $7, $8, $9, $10, $11, $12, $13,
       $14, $15, $16, $17::timestamptz, $18::timestamptz,
       $19, $20::jsonb
     )
     ON CONFLICT (dedupe_key) DO NOTHING`,
    [
      order.id,
      order.dedupeKey,
      order.hazardId,
      order.hazardCategory,
      order.hazardTitle,
      order.hazardOfficialStatus,
      order.affectedArea,
      order.coordinate.lat,
      order.coordinate.lng,
      order.priority,
      order.agencyCode,
      order.agencyName,
      order.aidPackage,
      order.recommendedAction,
      order.status,
      order.autoGenerated,
      order.notifiedAt,
      order.updatedAt,
      order.webhookDelivered,
      JSON.stringify(order.auditTrail),
    ]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function dbUpdateAidDispatch(order: AidDispatchOrder): Promise<void> {
  const pool = getPool();
  await pool.query(
    `UPDATE public.geochain_aid_dispatches
     SET status = $2,
         audit_trail = $3::jsonb,
         updated_at = $4::timestamptz
     WHERE id = $1`,
    [order.id, order.status, JSON.stringify(order.auditTrail), order.updatedAt]
  );
}
