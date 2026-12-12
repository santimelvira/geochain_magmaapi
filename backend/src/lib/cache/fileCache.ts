import fs from "node:fs";
import path from "node:path";
import {
  dbDeleteCache,
  dbReadCache,
  dbWriteCache,
  isDatabaseConfigured,
} from "../db/postgres";

export interface CachedRecord<T> {
  value: T;
  fetchedAt: string;
  expiresAt: string;
}

const CACHE_DIR = path.join(process.cwd(), ".cache");

// Global memory map preserved across Next.js dev HMR reloads
const globalForCache = globalThis as unknown as {
  __geochainMemCache?: Map<string, CachedRecord<unknown>>;
};

const memCache =
  globalForCache.__geochainMemCache ?? new Map<string, CachedRecord<unknown>>();
globalForCache.__geochainMemCache = memCache;

function ensureCacheDir() {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

function safeFilePath(key: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(CACHE_DIR, `${safeKey}.json`);
}

export function readCache<T>(key: string): {
  record: CachedRecord<T> | null;
  isExpired: boolean;
} {
  let rec = memCache.get(key) as CachedRecord<T> | undefined;

  if (!rec) {
    const filePath = safeFilePath(key);
    if (fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as CachedRecord<T>;
        if (parsed && parsed.expiresAt && parsed.fetchedAt) {
          rec = parsed;
          memCache.set(key, parsed);
        }
      } catch {
        return { record: null, isExpired: true };
      }
    }
  }

  if (!rec) {
    return { record: null, isExpired: true };
  }

  const isExpired = Date.now() >= new Date(rec.expiresAt).getTime();
  return { record: rec, isExpired };
}

export function writeCache<T>(key: string, value: T, ttlSeconds: number): CachedRecord<T> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
  const record: CachedRecord<T> = {
    value,
    fetchedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
  };

  memCache.set(key, record);

  try {
    ensureCacheDir();
    const targetPath = safeFilePath(key);
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), "utf8");
    fs.renameSync(tmpPath, targetPath);
  } catch {
    // Fallback gracefully to in-memory cache on read-only serverless filesystem
  }

  return record;
}

export function deleteCache(key: string): void {
  memCache.delete(key);
  try {
    const filePath = safeFilePath(key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore on read-only filesystem
  }
}

export async function readCacheAsync<T>(key: string): Promise<{
  record: CachedRecord<T> | null;
  isExpired: boolean;
}> {
  const mem = memCache.get(key) as CachedRecord<T> | undefined;
  if (mem) {
    const isExpired = Date.now() >= new Date(mem.expiresAt).getTime();
    if (!isExpired) {
      return { record: mem, isExpired: false };
    }
  }

  if (isDatabaseConfigured()) {
    try {
      const dbRec = await dbReadCache<T>(key);
      if (dbRec) {
        memCache.set(key, dbRec);
        const isExpired = Date.now() >= new Date(dbRec.expiresAt).getTime();
        return { record: dbRec, isExpired };
      }
    } catch (err) {
      console.warn(
        `[geochain-backend] Gagal membaca cache PostgreSQL (${key}): ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
    }
  }

  return readCache<T>(key);
}

export async function writeCacheAsync<T>(
  key: string,
  value: T,
  ttlSeconds: number
): Promise<CachedRecord<T>> {
  const record = writeCache(key, value, ttlSeconds);

  if (isDatabaseConfigured()) {
    try {
      await dbWriteCache(key, record);
    } catch (err) {
      console.warn(
        `[geochain-backend] Gagal menulis cache PostgreSQL (${key}): ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
    }
  }

  return record;
}

export async function deleteCacheAsync(key: string): Promise<void> {
  deleteCache(key);

  if (isDatabaseConfigured()) {
    try {
      await dbDeleteCache(key);
    } catch (err) {
      console.warn(
        `[geochain-backend] Gagal menghapus cache PostgreSQL (${key}): ${
          err instanceof Error ? err.message : "unknown error"
        }`
      );
    }
  }
}
