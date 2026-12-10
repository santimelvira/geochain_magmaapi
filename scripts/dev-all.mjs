#!/usr/bin/env node
/**
 * Menjalankan server pengembangan backend (port 4000) dan frontend (port 3000)
 * secara bersamaan dari satu terminal.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";

function startService(name, cwd) {
  const child = spawn(npmCmd, ["run", "dev"], {
    cwd,
    stdio: ["ignore", "pipe", "pipe"],
    shell: isWin,
  });

  child.stdout.on("data", (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.trim()) console.log(`[${name}] ${line}`);
    }
  });

  child.stderr.on("data", (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.trim()) console.error(`[${name}] ${line}`);
    }
  });

  child.on("exit", (code) => {
    console.log(`[${name}] berhenti dengan kode ${code ?? 0}`);
  });

  return child;
}

console.log("[dev-all] Menyalakan GEOCHAIN Backend (:4000) & Frontend (:3000)...");
const backendProc = startService("BACKEND", path.join(ROOT, "backend"));
const frontendProc = startService("FRONTEND", path.join(ROOT, "frontend"));

function shutdown() {
  console.log("\n[dev-all] Menghentikan seluruh proses...");
  backendProc.kill();
  frontendProc.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
