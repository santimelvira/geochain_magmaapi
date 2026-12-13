#!/usr/bin/env node
/**
 * Pengujian End-to-End Live (Smoke Test & Cross-Check Akurasi Data MAGMA):
 * Menyalakan server backend sementara (atau memakai yang sedang jalan di :4000),
 * lalu menguji seluruh endpoint utama & menampilkan bukti output nyata untuk dicocokkan
 * dengan portal resmi https://magma.esdm.go.id (sesuai Bagian 8.6 Peraturan).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const BASE = "http://localhost:4000";

async function isServerUp() {
  try {
    const r = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(2000) });
    return r.ok;
  } catch {
    return false;
  }
}

async function waitForServer(maxWaitMs = 10_000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    if (await isServerUp()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function main() {
  let spawned = null;
  const alreadyRunning = await isServerUp();

  if (!alreadyRunning) {
    const distEntry = path.join(ROOT, "backend", "dist", "index.js");
    if (!fs.existsSync(distEntry)) {
      console.error("[test:live] backend/dist/index.js belum ada. Jalankan: npm --prefix backend run build");
      process.exit(1);
    }
    spawned = spawn(process.execPath, [distEntry], {
      cwd: path.join(ROOT, "backend"),
      stdio: "ignore",
    });
    const ready = await waitForServer();
    if (!ready) {
      spawned.kill();
      console.error("[test:live] Gagal menyalakan backend di port 4000.");
      process.exit(1);
    }
  }

  let failures = 0;
  function check(label, cond, detail = "") {
    if (cond) {
      console.log(`  [PASS] ${label}${detail ? ` -> ${detail}` : ""}`);
    } else {
      failures += 1;
      console.error(`  [FAIL] ${label}${detail ? ` -> ${detail}` : ""}`);
    }
  }

  try {
    console.log("=== 1. CEK TOKEN CACHE & FEED RESMI API MAGMA (/api/magma) ===");
    const tokenCacheFile = path.join(ROOT, "backend", ".cache", "magma_bearer_token.json");
    check("File cache bearer token tersedia (hemat kuota 1 login/jam)", fs.existsSync(tokenCacheFile));

    const magmaRes = await fetch(`${BASE}/api/magma`);
    const magma = await magmaRes.json();
    check("HTTP 200 & success=true", magmaRes.ok && magma.success === true);
    check(
      'Atribusi wajib "MAGMA Indonesia, PVMBG" & timestamp tersedia',
      magma.attribution?.source === "MAGMA Indonesia, PVMBG" && Boolean(magma.attribution?.fetchedAt),
      `fetchedAt=${magma.attribution?.fetchedAt}`
    );

    const vList = magma.data?.volcanoes ?? [];
    const venList = magma.data?.eruptions ?? [];
    const eqList = magma.data?.earthquakes ?? [];
    const gmList = magma.data?.groundMovements ?? [];

    const siagaAwas = vList
      .filter((v) => (v.officialLevel ?? 1) >= 3)
      .map((v) => `${v.title} [${v.officialStatus}]`);

    check("Data Gunung Api Aktif terambil", vList.length > 50, `${vList.length} gunung api`);
    console.log(`         Sample Level III/IV saat ini: ${siagaAwas.slice(0, 5).join(", ") || "-"}`);

    check(
      "Data Letusan (VEN) terambil",
      venList.length > 0,
      `${venList.length} kejadian (terbaru: ${venList[0]?.title} @ ${venList[0]?.publishedAt})`
    );
    check(
      "Data Gempa Bumi & Potensi Tsunami terambil",
      eqList.length > 0,
      `${eqList.length} kajian (terbaru: ${eqList[0]?.title} [${eqList[0]?.officialStatus}])`
    );
    check(
      "Data Gerakan Tanah / Longsor terambil",
      gmList.length > 0,
      `${gmList.length} laporan (terbaru: ${gmList[0]?.title} [${gmList[0]?.officialStatus}])`
    );

    console.log("\n=== 2. CEK POLIGON KRB 4 BENCANA (/api/magma/location) ===");
    const merapiKrb = await (
      await fetch(`${BASE}/api/magma/location?lat=-7.542&lng=110.446`)
    ).json();
    check(
      "Titik Lereng Merapi -> KRB Gunung Api & Gerakan Tanah terdeteksi",
      merapiKrb.success &&
        merapiKrb.data?.volcano?.namobj === "MERAPI" &&
        Boolean(merapiKrb.data?.ground_movement?.unsur),
      `volcano=${merapiKrb.data?.volcano?.namobj}, longsor=${merapiKrb.data?.ground_movement?.unsur}`
    );

    const padangKrb = await (
      await fetch(`${BASE}/api/magma/location?lat=-0.9471&lng=100.3543`)
    ).json();
    check(
      "Titik Pesisir Padang -> KRB Tsunami & KRB Gempa Tinggi terdeteksi",
      padangKrb.success &&
        Boolean(padangKrb.data?.tsunami?.unsur) &&
        Boolean(padangKrb.data?.earthquake?.kelas),
      `tsunami=${padangKrb.data?.tsunami?.unsur}, gempa=${padangKrb.data?.earthquake?.kelas}`
    );

    console.log("\n=== 3. CEK LAYER GEOJSON GIS (/api/geo/analysis) ===");
    const geo = await (
      await fetch(`${BASE}/api/geo/analysis?studyAreaId=padang-tsunami-longsor`)
    ).json();
    check(
      "GeoJSON FeatureCollection RFC 7946 terbentuk valid",
      geo.success &&
        geo.data?.layers?.hazards?.type === "FeatureCollection" &&
        geo.data?.layers?.facilities?.features?.length > 0,
      `hazards=${geo.data?.layers?.hazards?.features?.length} fitur, facilities=${geo.data?.layers?.facilities?.features?.length}`
    );

    console.log("\n=== 4. CEK KEAMANAN RBAC & PEMBEDA RUTE GEOROUTE (/api/reports & /api/routing) ===");
    const unauthPost = await fetch(`${BASE}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roadName: "Uji Tanpa Login" }),
    });
    check("Kirim laporan tanpa login ditolak HTTP 401 (aman Bagian 7.1)", unauthPost.status === 401);

    const routeRes = await fetch(`${BASE}/api/routing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: { lat: -7.6647, lng: 110.4184 },
        destination: { lat: -7.6869, lng: 110.3418 },
        missionType: "evacuation",
        avoidVerifiedClosures: true,
      }),
    });
    const routeJson = await routeRes.json();
    const statuses = (routeJson.data?.routes ?? []).map((r) => `${r.routeStatus} (${r.distanceKm}km)`);
    check(
      "GeoRoute membedakan recommended_fastest vs affected_damaged",
      routeRes.ok &&
        routeJson.data?.routes?.some((r) => r.routeStatus === "recommended_fastest") &&
        routeJson.data?.routes?.some((r) => r.routeStatus === "affected_damaged"),
      statuses.join(" | ")
    );
  } finally {
    if (spawned) spawned.kill();
  }

  console.log("\n==========================================================");
  if (failures > 0) {
    console.error(`HASIL AKHIR: ${failures} pemeriksaan GAGAL.`);
    process.exit(1);
  }
  console.log("HASIL AKHIR: SEMUA PEMERIKSAAN LIVE API & LOGIKA GIS LULUS!");
}

main().catch((err) => {
  console.error("[test:live] Error:", err.message);
  process.exit(1);
});
