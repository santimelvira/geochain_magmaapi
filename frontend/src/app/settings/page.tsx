import { PageHeader } from "@/components/shared/PageHeader";
import { MAGMA_ATTRIBUTION_SOURCE, MAGMA_DISCLAIMER, MAGMA_OFFICIAL_URL } from "@/constants/attribution";

const OPEN_SOURCE_COMPONENTS = [
  { name: "Next.js (frontend/)", version: "16.x", role: "Frontend Web App & API Proxy Rewrite", license: "MIT" },
  { name: "React & React DOM (frontend/)", version: "19.x", role: "UI Library", license: "MIT" },
  { name: "Express (backend/)", version: "5.x", role: "Backend API & MAGMA Proxy Server", license: "MIT" },
  { name: "pg (backend/)", version: "8.x", role: "PostgreSQL / Supabase Persistence Client", license: "MIT" },
  { name: "TypeScript", version: "5.8.x", role: "Type-Safe Language (Frontend & Backend)", license: "Apache-2.0" },
  { name: "Tailwind CSS (frontend/)", version: "4.x", role: "Styling Framework", license: "MIT" },
  { name: "Leaflet (frontend/)", version: "1.9.4", role: "Interactive GIS Map Engine", license: "BSD-2-Clause" },
  { name: "OpenStreetMap & Overpass API", version: "Live", role: "Base Map Tiles & Public Facilities", license: "ODbL 1.0" },
  { name: "@turf/turf (backend/)", version: "7.x", role: "Geospatial Calculations & Avoid Polygons", license: "MIT" },
  { name: "OpenRouteService / OSRM", version: "v2 / v1", role: "Open-Source Emergency Routing", license: "Apache-2.0 / BSD-2-Clause" },
  { name: "Zod (backend/)", version: "4.x", role: "Runtime Input & Schema Validation", license: "MIT" },
  { name: "dotenv (backend/)", version: "16.x", role: "Server Environment Loader", license: "BSD-2-Clause" },
];

export default function SettingsPage() {
  return (
    <div className="space-y-3">
      <PageHeader
        eyebrow="Tata Kelola · Kepatuhan Open-Source"
        title="Pengaturan, Transparansi Data & Lisensi"
        description="Ringkasan kepatuhan teknis API MAGMA, atribusi sumber data, dan komponen perangkat lunak terbuka."
      />

      <section className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs">
        <h2 className="text-sm font-bold text-[#101D35]">Atribusi &amp; Batasan Sistem</h2>
        <p>
          <strong>Sumber Resmi Kebencanaan:</strong> {MAGMA_ATTRIBUTION_SOURCE} (
          <a
            href={MAGMA_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            {MAGMA_OFFICIAL_URL} ↗
          </a>
          )
        </p>
        <p className="text-slate-600">{MAGMA_DISCLAIMER}</p>
        <ul className="list-disc space-y-1 pl-5 pt-1 text-slate-600">
          <li>
            Autentikasi dan panggilan API MAGMA berjalan eksklusif di <code>backend/</code> dengan
            cache persisten PostgreSQL (TTL &ge; 120 detik, maks. 1 login/jam).
          </li>
          <li>
            Kredensial API disimpan hanya pada environment server dan tidak pernah berada di{" "}
            <code>frontend/</code> maupun repositori Git.
          </li>
          <li>
            Pelaporan kondisi jalan dan verifikasi dilindungi sesi HTTP-only cookie (RBAC) serta
            validasi skema Zod.
          </li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-bold text-[#101D35]">Daftar Komponen Open-Source &amp; Lisensi</h2>
        <div className="mt-2.5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-mono text-[11px] uppercase text-slate-500">
                <th className="py-2 pr-4">Komponen</th>
                <th className="py-2 pr-4">Versi</th>
                <th className="py-2 pr-4">Kegunaan</th>
                <th className="py-2">Lisensi</th>
              </tr>
            </thead>
            <tbody>
              {OPEN_SOURCE_COMPONENTS.map((c) => (
                <tr key={c.name} className="border-b border-slate-100">
                  <td className="py-2 pr-4 font-semibold text-[#101D35]">{c.name}</td>
                  <td className="py-2 pr-4 font-mono text-slate-600">{c.version}</td>
                  <td className="py-2 pr-4 text-slate-600">{c.role}</td>
                  <td className="py-2 font-mono text-[11px] font-semibold text-[#173B75]">
                    {c.license}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
