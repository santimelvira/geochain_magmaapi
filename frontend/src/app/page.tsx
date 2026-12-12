import Link from "next/link";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LiveHazardSnapshot } from "@/components/landing/LiveHazardSnapshot";

const HAZARD_SCOPES = [
  {
    code: "Gunung Api & VEN",
    endpoint: "/api/v2/volcano/list",
    detail: "Status resmi Level I-IV PVMBG, laporan letusan, dan radius rekomendasi.",
  },
  {
    code: "Gempa Bumi",
    endpoint: "/api/v2/earthquake-tsunami",
    detail: "Episenter, magnitudo, kedalaman, dan jarak ke fasilitas publik.",
  },
  {
    code: "Potensi Tsunami",
    endpoint: "/api/public/geohazard/my-location",
    detail: "Status potensi tsunami resmi dan cek zona KRB pesisir PVMBG.",
  },
  {
    code: "Gerakan Tanah",
    endpoint: "/api/v2/ground-movement",
    detail: "Tingkat kerentanan longsor dan koridor lereng terdampak.",
  },
];

const OPERATIONAL_MODULES = [
  {
    number: "01",
    title: "Auto-Dispatch & Notifikasi Dinas",
    description: "Deteksi wilayah terdampak dari MAGMA lalu kirim notifikasi pengerahan bantuan ke dinas terkait.",
    points: [
      "Pemetaan otomatis BPBD, Dinkes, Dinsos, PUPR, Basarnas",
      "Paket bantuan spesifik sesuai jenis bencana",
      "Pelacakan status: Terkirim, Dikonfirmasi, Berangkat, Tiba",
    ],
  },
  {
    number: "02",
    title: "GeoRoute: Rute Distribusi & Evakuasi",
    description: "Arahkan armada bantuan dinas lewat rute tercepat sambil menghindari jalan putus terverifikasi.",
    points: [
      "Rute tercepat vs rute alternatif",
      "Hindari otomatis laporan Verified",
      "Estimasi jarak & waktu tempuh armada",
    ],
  },
  {
    number: "03",
    title: "Peta Multi-Bahaya & Cek KRB",
    description: "Overlay 4 bahaya geologi resmi MAGMA di peta OpenStreetMap dengan cek KRB per titik.",
    points: [
      "Gunung Api, Gempa, Tsunami, dan Gerakan Tanah",
      "Lookup KRB resmi PVMBG per koordinat",
      "Pemetaan kedekatan RS, klinik, dan shelter",
    ],
  },
  {
    number: "04",
    title: "GeoTrust: Dukungan Verifikasi Jalan",
    description: "Lapisan pendukung agar armada dinas tidak terjebak di jalan rusak, longsor, atau tertutup abu.",
    points: [
      "Status Pending, Verified, Rejected, Expired",
      "Deteksi laporan ganda radius 250 m",
      "Riwayat audit verifikasi Pusdalops",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Deteksi Wilayah Terdampak",
    description: "Backend menarik feed resmi MAGMA v2 dan memetakan desa/wilayah terdampak.",
  },
  {
    step: "02",
    title: "Notifikasi Otomatis ke Dinas",
    description: "Sistem mengirim tiket pengerahan bantuan ke dinas terkait sesuai jenis bencana.",
  },
  {
    step: "03",
    title: "Cek Hambatan Akses (GeoTrust)",
    description: "Pusdalops memverifikasi kondisi jalan agar armada tidak melewati jalur putus.",
  },
  {
    step: "04",
    title: "Rute Distribusi Aman (GeoRoute)",
    description: "Armada dinas diarahkan ke lokasi terdampak melalui rute alternatif tercepat.",
  },
];

const GOVERNANCE_RULES = [
  "Status gunung api mengikuti publikasi resmi PVMBG tanpa modifikasi.",
  "Hanya laporan jalan berstatus Verified yang memicu pengalihan rute.",
  "Laporan Pending hanya tampil sebagai peringatan awal.",
  "Kedekatan bahaya bukan bukti kerusakan fisik jalan.",
  "Input laporan dibatasi khusus petugas dan verifikator terdaftar.",
];

const STAKEHOLDERS = [
  {
    agency: "BPBD & Pusdalops",
    focus: "Pantau situasi, verifikasi jalan, dan koordinasi posko.",
  },
  {
    agency: "Basarnas & Tim SAR",
    focus: "Cek posisi bahaya dan akses menuju lokasi operasi.",
  },
  {
    agency: "Dinas Kesehatan",
    focus: "Pantau RS terdampak dan rute rujukan ambulans.",
  },
  {
    agency: "Pemadam & Penyelamatan",
    focus: "Cek hambatan koridor sebelum pengerahan armada.",
  },
  {
    agency: "Tim Logistik",
    focus: "Rencanakan jalur distribusi bantuan ke pengungsian.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#101D35]">
      <LandingNavbar />

      <main>
        {/* 1. HERO — DEEP NAVY CONSISTENT WITH BRAND PALETTE */}
        <section
          id="ringkasan"
          className="relative scroll-mt-24 overflow-hidden bg-gradient-to-br from-[#101D35] via-[#152D55] to-[#1D4687] text-white"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 500"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
            preserveAspectRatio="none"
          >
            <path d="M-50 420 C220 330, 480 390, 760 280 S1060 240, 1260 170" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-50 460 C240 375, 500 430, 780 325 S1080 285, 1260 220" stroke="#FFFFFF" strokeWidth="1.5" />
            <path d="M-50 500 C260 420, 520 470, 800 370 S1100 330, 1260 270" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:px-8 lg:py-20">
            <div className="max-w-lg">
              <p className="inline-flex items-center rounded-md border border-blue-300/30 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-blue-100">
                GEOCHAIN · MAGMA API v2
              </p>

              <h1 className="mt-5 text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[2.65rem]">
                Koordinasi distribusi bantuan dinas dan evakuasi bencana geologi.
              </h1>

              <p className="mt-4 text-[15px] leading-6 text-blue-100">
                Hubungkan data resmi{" "}
                <strong className="font-semibold text-white">MAGMA Indonesia (PVMBG)</strong>{" "}
                untuk mendeteksi wilayah terdampak, mengirim notifikasi otomatis ke dinas terkait,
                dan mengarahkan rute bantuan aman.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-white px-5 text-sm font-semibold text-[#101D35] transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Masuk Ruang Operasional
                </Link>
                <a
                  href="#bahaya"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-blue-200/40 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Lihat Cakupan
                </a>
              </div>

              <p className="mt-7 border-l-2 border-blue-300/60 pl-3 text-xs leading-5 text-blue-100/90">
                Sistem pendukung keputusan operasional, bukan kanal peringatan dini resmi PVMBG.
              </p>
            </div>

            <LiveHazardSnapshot />
          </div>
        </section>

        {/* 2. CAKUPAN 4 BAHAYA */}
        <section id="bahaya" className="scroll-mt-24 border-b border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                  Cakupan Multi-Bahaya
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101D35]">
                  Empat bahaya geologi utama PVMBG.
                </h2>
              </div>
              <p className="text-sm text-slate-600">
                Data langsung dari MAGMA Open API v2 dan layanan KRB resmi.
              </p>
            </div>

            <div className="mt-9 grid divide-y divide-slate-200 border-y border-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {HAZARD_SCOPES.map(({ code, endpoint, detail }) => (
                <article
                  key={code}
                  className="flex flex-col py-6 sm:px-5 sm:first:pl-0 lg:px-6 lg:first:pl-0 lg:last:pr-0"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#2563EB]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-[#101D35]">{code}</h3>
                  </div>
                  <p className="mt-2.5 flex-1 text-sm leading-6 text-slate-700">{detail}</p>
                  <p className="mt-4 font-mono text-[11px] font-medium text-[#173B75]">{endpoint}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. MODUL OPERASIONAL */}
        <section id="modul" className="scroll-mt-24 border-b border-blue-200/70 bg-[#EEF4FC] px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                Modul Operasional
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101D35]">
                Dari data kejadian hingga rencana rute.
              </h2>
            </div>

            <div className="mt-9 grid gap-5 lg:grid-cols-2">
              {OPERATIONAL_MODULES.map(({ number, title, description, points }) => (
                <article
                  key={number}
                  className="rounded-xl border border-blue-200/80 bg-white p-6 shadow-xs"
                >
                  <span className="font-mono text-xs font-bold text-[#2563EB]">{number}</span>
                  <h3 className="mt-1.5 text-base font-bold text-[#101D35]">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700">{description}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-slate-200/80 pt-3.5 text-xs font-medium text-slate-700">
                    {points.map((point) => (
                      <li key={point} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. ALUR & TATA KELOLA */}
        <section
          id="tata-kelola"
          className="scroll-mt-24 border-b border-slate-200 bg-white px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                Alur Operasional
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101D35]">
                Empat tahap pemrosesan data.
              </h2>

              <ol className="mt-7 divide-y divide-slate-200 border-y border-slate-200">
                {WORKFLOW_STEPS.map(({ step, title, description }) => (
                  <li key={step} className="grid grid-cols-[2.25rem_1fr] gap-3 py-4">
                    <span className="pt-0.5 font-mono text-xs font-bold text-[#2563EB]">
                      {step}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#101D35]">{title}</h3>
                      <p className="mt-0.5 text-xs leading-5 text-slate-700">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="overflow-hidden rounded-xl border border-blue-200/80 bg-[#EEF4FC]">
              <div className="bg-[#101D35] px-6 py-4 text-white">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-blue-200">
                  Batasan &amp; Kepatuhan
                </p>
                <h3 className="mt-1 text-base font-bold">Aturan tata kelola informasi.</h3>
              </div>

              <div className="p-6">
                <ul className="divide-y divide-blue-200/70 text-sm leading-6 text-slate-800">
                  {GOVERNANCE_RULES.map((rule) => (
                    <li key={rule} className="py-3 first:pt-0 last:pb-0">
                      {rule}
                    </li>
                  ))}
                </ul>

                <p className="mt-5 border-t border-blue-200/80 pt-4 text-xs text-slate-700">
                  Peringatan resmi tetap merujuk ke{" "}
                  <a
                    href="https://magma.esdm.go.id/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#173B75] hover:underline"
                  >
                    magma.esdm.go.id ↗
                  </a>{" "}
                  dan BPBD setempat.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. PERAN & INSTANSI */}
        <section
          id="instansi"
          className="scroll-mt-24 bg-[#101D35] px-4 py-16 text-white sm:px-6 lg:px-8"
        >
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-300">
                  Tata Akses (RBAC)
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
                  Khusus koordinasi instansi darurat.
                </h2>

                <div className="mt-6 divide-y divide-white/15 border-y border-white/15">
                  <div className="py-4">
                    <p className="font-mono text-[11px] font-semibold text-blue-300">
                      Officer · Petugas Lapangan
                    </p>
                    <p className="mt-1 text-xs leading-5 text-blue-100">
                      Pantau peta bahaya, cek rute alternatif, dan kirim laporan kondisi jalan.
                    </p>
                  </div>
                  <div className="py-4">
                    <p className="font-mono text-[11px] font-semibold text-blue-300">
                      Verifier · Verifikator Pusdalops
                    </p>
                    <p className="mt-1 text-xs leading-5 text-blue-100">
                      Validasi laporan lapangan menjadi Verified, Rejected, atau Expired.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-7">
                <div className="divide-y divide-white/15 border-y border-white/15">
                  {STAKEHOLDERS.map(({ agency, focus }) => (
                    <div
                      key={agency}
                      className="grid gap-1 py-3.5 sm:grid-cols-[12rem_1fr] sm:items-baseline sm:gap-4"
                    >
                      <h3 className="text-sm font-semibold text-white">{agency}</h3>
                      <p className="text-xs leading-5 text-blue-100">{focus}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-blue-400/30 bg-[#173B75] p-5 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-bold text-white">Portal Operasional GEOCHAIN</p>
                    <p className="mt-0.5 text-xs text-blue-100">
                      Masuk dengan akun petugas atau verifikator terdaftar.
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-white px-4 text-sm font-semibold text-[#101D35] transition hover:bg-blue-50"
                  >
                    Masuk Petugas
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#0B1528] px-4 py-10 text-blue-100/80 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_1.1fr_0.9fr]">
            <div>
              <p className="text-sm font-bold tracking-[0.08em] text-white">GEOCHAIN</p>
              <p className="mt-2 max-w-xs text-xs leading-5 text-blue-100/75">
                Platform GIS pendukung keputusan evakuasi dan distribusi bantuan bencana geologi.
              </p>
            </div>

            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                Sumber Data
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-blue-100/75">
                <li>MAGMA Indonesia, PVMBG (Badan Geologi KESDM)</li>
                <li>OpenStreetMap / Overpass API</li>
                <li>OpenRouteService / OSRM</li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                Tim Pengembang
              </p>
              <ul className="mt-2 space-y-1 text-xs leading-5 text-blue-100/75">
                <li>Melpi (Frontend &amp; UI)</li>
                <li>Adnan (Backend &amp; Deploy)</li>
                <li>Yuli (GIS &amp; Logika Sistem)</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-5 text-[11px] leading-5 text-blue-200/60">
            <p>
              Bukan kanal peringatan dini resmi PVMBG, BMKG, atau BNPB. Keputusan lapangan tetap
              mengikuti arahan instansi berwenang.
            </p>
            <p className="mt-1.5">© {new Date().getFullYear()} GEOCHAIN · MAGMA API Hackathon 2026.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
