import { MAGMA_ATTRIBUTION_SOURCE, MAGMA_DISCLAIMER, MAGMA_OFFICIAL_URL } from "@/constants/attribution";
import { PageHeader } from "@/components/shared/PageHeader";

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
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Transparansi &amp; Informasi"
        title="Pengaturan, Transparansi Data &amp; Lisensi Open-Source"
        description={
          <>
            Ringkasan kepatuhan teknis, keamanan akses API MAGMA, atribusi data, dan daftar komponen
            perangkat lunak terbuka GEOCHAIN (arsitektur terpisah <code>frontend/</code> &amp;{" "}
            <code>backend/</code>).
          </>
        }
      />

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
