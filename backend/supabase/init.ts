import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { dbWriteCache } from "../src/lib/db/postgres";
import { listRoadReportsAsync } from "../src/services/reportStore";

async function main() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL belum diset di backend/.env");
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  const pool = new Pool({
    connectionString,
    connectionTimeoutMillis: 25_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  try {
    const sqlPath = path.join(process.cwd(), "supabase", "schema.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    await pool.query(sql);

    const tables = await pool.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name LIKE 'geochain_%'
       ORDER BY table_name`
    );
    console.log("Tabel aktif:", tables.rows.map((r) => r.table_name).join(", "));

    const tokenFile = path.join(process.cwd(), ".cache", "magma_bearer_token.json");
    if (fs.existsSync(tokenFile)) {
      const parsed = JSON.parse(fs.readFileSync(tokenFile, "utf8"));
      if (parsed?.value?.token && parsed?.fetchedAt && parsed?.expiresAt) {
        await dbWriteCache("magma_bearer_token", parsed);
        console.log("Token MAGMA lokal berhasil disinkronkan ke Supabase (geochain_kv_cache).");
      }
    }

    const reports = await listRoadReportsAsync();
    console.log("Jumlah laporan GeoTrust di Supabase:", reports.length);
  } finally {
    await pool.end();
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Gagal inisialisasi Supabase:", err instanceof Error ? err.message : err);
  process.exit(1);
});
