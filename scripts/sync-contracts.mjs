#!/usr/bin/env node
/**
 * Menyinkronkan kontrak TypeScript (types/) dan konstanta bersama (constants/attribution.ts)
 * dari backend/src (sumber kanonik) ke frontend/src agar tim tidak pernah mengalami drift tipe.
 *
 * Penggunaan:
 *   node scripts/sync-contracts.mjs          # Salin & sinkronkan
 *   node scripts/sync-contracts.mjs --check  # Periksa apakah sudah sinkron (exit 1 jika berbeda)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const checkOnly = process.argv.includes("--check");

const BACKEND_TYPES_DIR = path.join(ROOT, "backend", "src", "types");
const FRONTEND_TYPES_DIR = path.join(ROOT, "frontend", "src", "types");

const BACKEND_ATTR = path.join(ROOT, "backend", "src", "constants", "attribution.ts");
const FRONTEND_ATTR = path.join(ROOT, "frontend", "src", "constants", "attribution.ts");

function normalizeEol(text) {
  return text.replace(/\r\n/g, "\n");
}

function transformAttributionForFrontend(content) {
  return content.replace(
    'import type { StudyAreaPreset } from "../types";',
    'import type { StudyAreaPreset } from "@/types";'
  );
}

let driftCount = 0;
let syncedCount = 0;

if (!fs.existsSync(BACKEND_TYPES_DIR)) {
  console.error("[sync-contracts] Folder backend/src/types tidak ditemukan.");
  process.exit(1);
}

fs.mkdirSync(FRONTEND_TYPES_DIR, { recursive: true });

const typeFiles = fs.readdirSync(BACKEND_TYPES_DIR).filter((f) => f.endsWith(".ts"));

for (const file of typeFiles) {
  const srcPath = path.join(BACKEND_TYPES_DIR, file);
  const dstPath = path.join(FRONTEND_TYPES_DIR, file);
  const srcContent = fs.readFileSync(srcPath, "utf8");
  const dstContent = fs.existsSync(dstPath) ? fs.readFileSync(dstPath, "utf8") : "";

  if (normalizeEol(srcContent) !== normalizeEol(dstContent)) {
    if (checkOnly) {
      console.error(`[sync-contracts] DRIFT terdeteksi pada types/${file}`);
      driftCount += 1;
    } else {
      fs.writeFileSync(dstPath, srcContent, "utf8");
      syncedCount += 1;
      console.log(`[sync-contracts] Disinkronkan: frontend/src/types/${file}`);
    }
  }
}

if (fs.existsSync(BACKEND_ATTR)) {
  const expectedFrontendAttr = transformAttributionForFrontend(
    fs.readFileSync(BACKEND_ATTR, "utf8")
  );
  const currentFrontendAttr = fs.existsSync(FRONTEND_ATTR)
    ? fs.readFileSync(FRONTEND_ATTR, "utf8")
    : "";

  if (normalizeEol(expectedFrontendAttr) !== normalizeEol(currentFrontendAttr)) {
    if (checkOnly) {
      console.error("[sync-contracts] DRIFT terdeteksi pada constants/attribution.ts");
      driftCount += 1;
    } else {
      fs.mkdirSync(path.dirname(FRONTEND_ATTR), { recursive: true });
      fs.writeFileSync(FRONTEND_ATTR, expectedFrontendAttr, "utf8");
      syncedCount += 1;
      console.log("[sync-contracts] Disinkronkan: frontend/src/constants/attribution.ts");
    }
  }
}

if (checkOnly) {
  if (driftCount > 0) {
    console.error(
      `[sync-contracts] GAGAL: ${driftCount} file kontrak belum sinkron. Jalankan: npm run sync:contracts`
    );
    process.exit(1);
  }
  console.log("[sync-contracts] OK: seluruh kontrak backend & frontend sinkron.");
} else {
  console.log(
    syncedCount > 0
      ? `[sync-contracts] Selesai menyinkronkan ${syncedCount} file.`
      : "[sync-contracts] Seluruh kontrak sudah sinkron (tidak ada perubahan)."
  );
}
