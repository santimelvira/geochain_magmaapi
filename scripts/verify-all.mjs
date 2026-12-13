#!/usr/bin/env node
/**
 * Menjalankan seluruh pemeriksaan kualitas sebelum Pull Request / pengumpulan:
 * 1. Sinkronisasi kontrak tipe (backend <-> frontend)
 * 2. Unit test logika GIS, spasial & aturan verifikasi
 * 3. Audit keamanan dependensi & secret scan
 * 4. Typecheck + Build backend
 * 5. Build + Typecheck frontend
 */
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const steps = [
  { label: "Check Shared TypeScript Contracts", cmd: "node scripts/sync-contracts.mjs --check", cwd: ROOT },
  { label: "GIS, Spatial & Verification Logic Unit Tests", cmd: "npm test", cwd: path.join(ROOT, "backend") },
  { label: "Security Audit & Secret Leak Check", cmd: "node scripts/audit-and-compliance.mjs", cwd: ROOT },
  { label: "Backend Typecheck & Build", cmd: "npm run typecheck && npm run build", cwd: path.join(ROOT, "backend") },
  { label: "Frontend Build & Typecheck", cmd: "npm run build && npm run typecheck", cwd: path.join(ROOT, "frontend") },
];

for (const step of steps) {
  console.log(`\n=== [VERIFY] ${step.label} ===`);
  const start = Date.now();
  execSync(step.cmd, { cwd: step.cwd, stdio: "inherit" });
  console.log(`=== [OK] ${step.label} (${((Date.now() - start) / 1000).toFixed(1)}s) ===`);
}

console.log("\n[VERIFY] SELURUH PEMERIKSAAN LULUS! Siap di-commit / Pull Request.");
