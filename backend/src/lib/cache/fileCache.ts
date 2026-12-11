import fs from "node:fs";
import path from "node:path";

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
