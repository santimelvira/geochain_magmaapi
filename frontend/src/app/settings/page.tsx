"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/shared/PageHeader";
import {
  MAGMA_ATTRIBUTION_SOURCE,
  MAGMA_DISCLAIMER,
  MAGMA_OFFICIAL_URL,
  STUDY_AREA_PRESETS,
} from "@/constants/attribution";
import type { SessionUser } from "@/types";

const OPEN_SOURCE_COMPONENTS = [
  { name: "Next.js (frontend/)", version: "16.x", role: "Frontend Web App & API Proxy Rewrite", license: "MIT" },
  { name: "React & React DOM (frontend/)", version: "19.x", role: "UI Library", license: "MIT" },
  { name: "Express (backend/)", version: "5.x", role: "Standalone Backend API & MAGMA Proxy Server", license: "MIT" },
  { name: "TypeScript", version: "5.8.x", role: "Type-Safe Language (Frontend & Backend)", license: "Apache-2.0" },
  { name: "Tailwind CSS (frontend/)", version: "4.x", role: "Styling Framework", license: "MIT" },
  { name: "Leaflet (frontend/)", version: "1.9.4", role: "Interactive GIS Map Engine", license: "BSD-2-Clause" },
  { name: "OpenStreetMap & Overpass API", version: "Live", role: "Base Map Tiles & Public Facilities", license: "ODbL 1.0" },
  { name: "@turf/turf (backend/)", version: "7.x", role: "Geospatial Calculations & Avoid Polygons", license: "MIT" },
  { name: "OpenRouteService / OSRM", version: "v2 / v1", role: "Open-Source Emergency Routing", license: "Apache-2.0 / BSD-2-Clause" },
  { name: "Zod (backend/)", version: "4.x", role: "Runtime Input & Schema Validation", license: "MIT" },
  { name: "dotenv (backend/)", version: "16.x", role: "Server Environment Loader", license: "BSD-2-Clause" },
  { name: "Lucide React (frontend/)", version: "0.511.x", role: "UI Icon Set", license: "ISC" },
];

export default function SettingsPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth/login", { cache: "no-store", signal: controller.signal })
      .then((r) => r.json())
      .then((json: { data?: { user?: SessionUser | null } }) => {
        setUser(json.data?.user ?? null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSessionLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Transparansi &amp; Informasi"
        title="Pengaturan, Transparansi Data &amp; Lisensi Open-Source"
        description={
          <>
            Informasi profil sesi aktif, daftar koridor area studi, kepatuhan teknis keamanan API
            MAGMA, atribusi data, dan daftar komponen perangkat lunak terbuka GEOCHAIN (versi{" "}
            <strong>0.1.0</strong> · arsitektur terpisah <code>frontend/</code> &amp;{" "}
            <code>backend/</code>).
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        <section className="space-y-2 rounded-2xl border border-blue-100 bg-white p-5 text-xs shadow-sm shadow-blue-900/5">
          <h2 className="text-sm font-bold text-[#101D35]">Profil Pengguna &amp; Sesi Aktif</h2>
          {sessionLoading ? (
            <p className="text-slate-500">Memuat informasi sesi pengguna...</p>
          ) : user ? (
            <dl className="grid grid-cols-[110px_1fr] gap-y-1.5 text-slate-700">
              <dt className="font-semibold text-slate-500">Nama</dt>
              <dd className="font-semibold text-[#101D35]">{user.name}</dd>
              <dt className="font-semibold text-slate-500">Email</dt>
              <dd>{user.email}</dd>
              <dt className="font-semibold text-slate-500">Peran</dt>
              <dd>{user.role === "verifier" ? "Verifikator Pusdalops" : "Petugas Lapangan"}</dd>
              <dt className="font-semibold text-slate-500">Instansi</dt>
              <dd>{user.agency}</dd>
            </dl>
          ) : (
            <p className="text-slate-500">Sesi petugas belum aktif atau tidak tersedia.</p>
          )}
        </section>

        <section className="space-y-2 rounded-2xl border border-blue-100 bg-white p-5 text-xs shadow-sm shadow-blue-900/5">
          <h2 className="text-sm font-bold text-[#101D35]">Area Studi Aktif &amp; Versi Aplikasi</h2>
          <p className="text-slate-600">
            Area studi default: <strong>{STUDY_AREA_PRESETS[0].name}</strong> (
            {STUDY_AREA_PRESETS[0].province}). Tersedia <strong>{STUDY_AREA_PRESETS.length}</strong>{" "}
            koridor area studi terkendali untuk query OpenStreetMap Overpass.
          </p>
          <p className="text-slate-500">
            Versi platform: <code>GEOCHAIN v0.1.0</code> (Next.js 16 + Express 5 + Turf.js)
          </p>
        </section>
      </div>

      <section className="space-y-2 rounded-2xl border border-blue-100 bg-white p-5 text-xs shadow-sm shadow-blue-900/5">
        <h2 className="text-sm font-bold text-[#101D35]">Atribusi &amp; Batasan Sistem</h2>
        <p>
          <strong>Sumber Resmi Kebencanaan:</strong> {MAGMA_ATTRIBUTION_SOURCE} (
          <a
            href={MAGMA_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline"
          >
            {MAGMA_OFFICIAL_URL}
          </a>
          )
        </p>
        <p className="text-slate-600">{MAGMA_DISCLAIMER}</p>
        <ul className="list-disc pl-5 text-slate-600 space-y-1 pt-1">
          <li>
            Seluruh autentikasi dan panggilan API MAGMA dilakukan eksklusif di server{" "}
            <code>backend/</code> dengan cache persisten (TTL &ge; 120 detik) dan penggunaan ulang
            bearer token (maks. 1 login/jam).
          </li>
          <li>
            Kredensial API disimpan hanya di <code>backend/.env</code> dan tidak pernah berada di
            folder <code>frontend/</code> maupun repositori Git.
          </li>
          <li>
            Fungsi pencatatan laporan jalan dan verifikasi dilindungi oleh sesi HTTP-only cookie
            berbasis peran (RBAC) serta validasi skema Zod.
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm shadow-blue-900/5">
        <h2 className="text-sm font-bold text-[#101D35]">
          Daftar Komponen Open-Source &amp; Lisensi
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Komponen</th>
                <th className="py-2 pr-4">Versi</th>
                <th className="py-2 pr-4">Kegunaan</th>
                <th className="py-2">Lisensi</th>
              </tr>
            </thead>
            <tbody>
              {OPEN_SOURCE_COMPONENTS.map((c) => (
                <tr key={c.name} className="border-b border-slate-100">
                  <td className="py-2 pr-4 font-semibold text-slate-900">{c.name}</td>
                  <td className="py-2 pr-4 text-slate-600">{c.version}</td>
                  <td className="py-2 pr-4 text-slate-600">{c.role}</td>
                  <td className="py-2 font-mono text-[11px] text-emerald-700">{c.license}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
