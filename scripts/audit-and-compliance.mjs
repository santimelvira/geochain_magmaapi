#!/usr/bin/env node
/**
 * Pemindai kebocoran secret, audit kerentanan dependensi (npm audit),
 * dan generator inventaris lisensi komponen open-source (kepatuhan Bagian 6.5, 7.2, & 10.7 PDF).
 *
 * Menghasilkan laporan ke: docs/laporan-keamanan-dan-lisensi.md
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const IGNORED_DIRS = new Set([
  ".git",
  "node_modules",
  ".next",
  "dist",
  "out",
  "build",
  ".cache",
  "coverage",
]);

function isIgnoredEnvFile(fileName) {
  if (fileName === ".env.example") return false;
  return fileName === ".env" || fileName.startsWith(".env.");
}

function collectCommittableFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        collectCommittableFiles(path.join(dir, entry.name), acc);
      }
    } else if (entry.isFile()) {
      if (!isIgnoredEnvFile(entry.name) && !entry.name.endsWith(".tsbuildinfo")) {
        acc.push(path.join(dir, entry.name));
      }
    }
  }
  return acc;
}

const SECRET_PATTERNS = [
  {
    name: "Hardcoded JWT / MAGMA Secret Token",
    regex: /eyJhbGciOiJIUz[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  },
  {
    name: "Private Key Block",
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    name: "Assigned Real MAGMA_SECRET_KEY",
    regex: /MAGMA_SECRET_KEY\s*=\s*(?!your-magma-secret-key\b|\s*$)[^\s#]{24,}/,
  },
];

console.log("[audit-compliance] 1/3 Memindai potensi kebocoran secret pada berkas repository...");
const files = collectCommittableFiles(ROOT);
const leaks = [];

for (const filePath of files) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, "/");
  // Skip binary files
  if (/\.(png|jpg|jpeg|webp|ico|pdf|woff2?)$/i.test(rel)) continue;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rule of SECRET_PATTERNS) {
    if (rule.regex.test(content)) {
      leaks.push({ file: rel, rule: rule.name });
    }
  }
}

if (leaks.length > 0) {
  console.error("[audit-compliance] BAHAYA! Ditemukan potensi secret pada file yang tidak di-ignore:");
  for (const l of leaks) {
    console.error(`  - ${l.file} (${l.rule})`);
  }
  process.exit(1);
}
console.log(`[audit-compliance] OK: ${files.length} berkas dipindai, 0 kebocoran secret.`);

function runNpmAudit(subDir) {
  const cwd = path.join(ROOT, subDir);
  try {
    const out = execSync("npm audit --json", { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return JSON.parse(out);
  } catch (err) {
    if (err && typeof err === "object" && "stdout" in err && err.stdout) {
      return JSON.parse(String(err.stdout));
    }
    throw err;
  }
}

console.log("[audit-compliance] 2/3 Menjalankan npm audit pada backend/ dan frontend/...");
const backendAudit = runNpmAudit("backend");
const frontendAudit = runNpmAudit("frontend");

function summarizeVulns(auditJson) {
  const v = auditJson?.metadata?.vulnerabilities ?? {};
  return {
    info: v.info ?? 0,
    low: v.low ?? 0,
    moderate: v.moderate ?? 0,
    high: v.high ?? 0,
    critical: v.critical ?? 0,
    total: v.total ?? 0,
  };
}

const bSum = summarizeVulns(backendAudit);
const fSum = summarizeVulns(frontendAudit);

function collectPackagesInventory(subDir) {
  const pkgPath = path.join(ROOT, subDir, "package.json");
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const allDeps = [
    ...Object.entries(pkg.dependencies ?? {}).map(([name, range]) => ({ name, range, scope: "runtime" })),
    ...Object.entries(pkg.devDependencies ?? {}).map(([name, range]) => ({ name, range, scope: "dev" })),
  ];

  return allDeps.map((dep) => {
    const modPkgPath = path.join(ROOT, subDir, "node_modules", dep.name, "package.json");
    let version = dep.range;
    let license = "UNKNOWN";
    let sourceUrl = `https://www.npmjs.com/package/${dep.name}`;

    if (fs.existsSync(modPkgPath)) {
      const modPkg = JSON.parse(fs.readFileSync(modPkgPath, "utf8"));
      version = modPkg.version || version;
      license =
        typeof modPkg.license === "string"
          ? modPkg.license
          : modPkg.license?.type || "UNKNOWN";
      const repo =
        typeof modPkg.repository === "string"
          ? modPkg.repository
          : modPkg.repository?.url || modPkg.homepage;
      if (repo) {
        sourceUrl = String(repo).replace(/^git\+/, "").replace(/\.git$/, "");
      }
    }

    return {
      workspace: subDir,
      name: dep.name,
      version,
      scope: dep.scope,
      license,
      sourceUrl,
    };
  });
}

console.log("[audit-compliance] 3/3 Menyusun laporan keamanan & lisensi open-source...");
const inventory = [
  ...collectPackagesInventory("backend"),
  ...collectPackagesInventory("frontend"),
];

const generatedAt = new Date().toISOString();
const reportPath = path.join(ROOT, "docs", "laporan-keamanan-dan-lisensi.md");

const mdLines = [
  "# Laporan Pemindaian Keamanan Dependensi & Inventaris Lisensi Open-Source",
  "",
  `> Dihasilkan otomatis oleh \`scripts/audit-and-compliance.mjs\` pada \`${generatedAt}\` untuk memenuhi **Bagian 6.5**, **Bagian 7.2**, dan **Bagian 10.7** *Peraturan & Ketentuan Teknis MAGMA API Hackathon 2026*.`,
  "",
  "## 1. Hasil Pemindaian Kebocoran Kredensial (Secret Scan)",
  "",
  `- **Berkas Repository Dipindai:** ${files.length} berkas (mengecualikan \`.env\` lokal yang di-ignore Git)`,
  "- **Temuan Kredensial / Token Bocor:** **0 temuan**",
  "- **Perlindungan `.gitignore`:** `backend/.env`, `frontend/.env.local`, dan `**/.cache/` terisolasi dari Git.",
  "",
  "## 2. Hasil Pemindaian Kerentanan Dependensi (`npm audit`)",
  "",
  "| Modul | Critical | High | Moderate | Low | Total Kerentanan |",
  "| :--- | :---: | :---: | :---: | :---: | :---: |",
  `| \`backend/\` | ${bSum.critical} | ${bSum.high} | ${bSum.moderate} | ${bSum.low} | **${bSum.total}** |`,
  `| \`frontend/\` | ${fSum.critical} | ${fSum.high} | ${fSum.moderate} | ${fSum.low} | **${fSum.total}** |`,
  "",
  "## 3. Daftar Komponen Perangkat Lunak & Lisensi Open-Source",
  "",
  "| Workspace | Nama Paket | Versi Terpasang | Kategori | Lisensi | Sumber |",
  "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ...inventory.map(
    (it) =>
      `| \`${it.workspace}\` | \`${it.name}\` | \`${it.version}\` | ${it.scope} | \`${it.license}\` | ${it.sourceUrl} |`
  ),
  "",
  "## 4. Layanan Data & Geospasial Eksternal Terbuka",
  "",
  "| Layanan | Peran pada GEOCHAIN | Lisensi / Ketentuan |",
  "| :--- | :--- | :--- |",
  "| **MAGMA Indonesia Open API v2 (PVMBG)** | Sumber resmi data gunung api, letusan, gempa bumi, gerakan tanah, & lookup KRB | Resmi PVMBG – Badan Geologi – Kementerian ESDM |",
  "| **OpenStreetMap & Overpass API** | Peta dasar (base tiles) & data fasilitas publik (RS, puskesmas, posko) | ODbL 1.0 (Open Data Commons Open Database License) |",
  "| **OpenRouteService / OSRM** | Mesin perutean jalan & penghindaran area penutupan terverifikasi | Apache-2.0 / BSD-2-Clause |",
  "",
];

fs.writeFileSync(reportPath, mdLines.join("\n"), "utf8");
console.log(`[audit-compliance] Laporan tersimpan di: docs/laporan-keamanan-dan-lisensi.md`);

if (bSum.critical + bSum.high + fSum.critical + fSum.high > 0) {
  console.error("[audit-compliance] GAGAL: Ditemukan kerentanan High/Critical pada npm audit!");
  process.exit(1);
}

console.log("[audit-compliance] SUKSES: 0 kerentanan High/Critical di backend & frontend.");
