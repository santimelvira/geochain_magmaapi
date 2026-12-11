import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Flame,
  HeartPulse,
  Map,
  Navigation,
  Radio,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { LandingSectionIndicator } from "@/components/landing/LandingSectionIndicator";
import { LandingNavbar } from "@/components/landing/LandingNavbar";

const features = [
  {
    number: "01",
    icon: Map,
    title: "Disaster Map",
    description:
      "Tinjau informasi kejadian dari sumber resmi bersama konteks geografis dan atribusi yang jelas.",
    color: "text-blue-700",
    surface: "bg-blue-50",
  },
  {
    number: "02",
    icon: Navigation,
    title: "GeoRoute",
    description:
      "Tinjau rute dan alternatif yang tersedia, beserta peringatan akses dan dasar rekomendasinya.",
    color: "text-indigo-700",
    surface: "bg-indigo-50",
  },
  {
    number: "03",
    icon: ShieldCheck,
    title: "GeoTrust",
    description:
      "Kelola laporan kondisi jalan dan tampilkan status verifikasinya sebelum digunakan dalam keputusan.",
    color: "text-emerald-700",
    surface: "bg-emerald-50",
  },
  {
    number: "04",
    icon: Building2,
    title: "Infrastructure Mapping",
    description:
      "Temukan fasilitas publik yang relevan untuk mendukung respons dan perencanaan distribusi bantuan.",
    color: "text-violet-700",
    surface: "bg-violet-50",
  },
];

const workflow = [
  {
    icon: Radio,
    title: "Kumpulkan informasi",
    text: "Gunakan sumber data bencana dan geografis yang tersedia, dengan sumber dan keterbatasannya.",
  },
  {
    icon: Map,
    title: "Pahami konteks wilayah",
    text: "Lihat hubungan lokasi kejadian, jaringan jalan, fasilitas, dan laporan pada peta.",
  },
  {
    icon: ShieldCheck,
    title: "Tinjau kondisi akses",
    text: "Catat kondisi jalan dan bedakan laporan awal dari informasi yang telah diverifikasi.",
  },
  {
    icon: Navigation,
    title: "Pertimbangkan rute",
    text: "Tinjau rute yang dikembalikan layanan dan peringatan sebagai bahan pertimbangan petugas.",
  },
];

const awarenessLayers = [
  { icon: Map, title: "Informasi kejadian", detail: "Sumber dan waktu data" },
  { icon: Navigation, title: "Konteks akses", detail: "Rute dan kondisi yang diketahui" },
  { icon: ShieldCheck, title: "Status laporan", detail: "Pembedaan laporan dan verifikasi" },
  { icon: Building2, title: "Fasilitas publik", detail: "Infrastruktur yang relevan" },
];

const audiences = [
  {
    icon: Building2,
    title: "BNPB / BPBD",
    description: "Koordinasi situasi dan akses wilayah",
  },
  {
    icon: Flame,
    title: "Fire & Rescue",
    description: "Informasi geografis untuk tim pemadam",
  },
  {
    icon: Radio,
    title: "Tim SAR",
    description: "Konteks lokasi untuk operasi pencarian",
  },
  {
    icon: HeartPulse,
    title: "Ambulans & medis",
    description: "Pertimbangan akses menuju layanan darurat",
  },
  {
    icon: UsersRound,
    title: "Instansi tanggap darurat",
    description: "Kolaborasi berdasarkan informasi yang tersedia",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F5F8FC] text-slate-900">
      <LandingNavbar />

      <main>
        <section id="hero" data-scroll-section className="landing-hero relative isolate overflow-hidden bg-gradient-to-br from-[#101D35] via-[#174783] to-[#2563EB] text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:linear-gradient(to_right,black,transparent_85%)]" />
          </div>
          <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[0.92fr_1.08fr] lg:px-8 lg:py-24">
            <div className="relative z-10 max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.13em] text-blue-100 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
                From Hazard Intelligence to Emergency Action
              </div>
              <h1 className="mt-6 text-[2.55rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.8rem]">
                See the Risk.
                <br />
                Understand the Impact.
                <br />
                <span className="text-blue-200">Plan the Response.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-blue-50/90 sm:text-lg sm:leading-8">
                GEOCHAIN menghubungkan informasi bencana, konteks geografis, laporan kondisi
                jalan, dan intelijen rute untuk mendukung keputusan tanggap darurat yang lebih
                terinformasi.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="#tentang"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101D35] shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Explore GEOCHAIN <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Login Petugas <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Sumber data transparan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Status laporan dibedakan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  Dirancang untuk petugas
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[620px] lg:pl-3">
              <div className="absolute -inset-5 rounded-[2rem] bg-cyan-200/20 blur-2xl" />
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/60 bg-white p-3 shadow-2xl shadow-slate-950/25 sm:p-4">
                <div className="flex items-center justify-between border-b border-slate-100 px-2 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101D35] text-white">
                      <Map className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900">GEOCHAIN · Geographic Overview</p>
                      <p className="text-[10px] text-slate-500">Ilustrasi konsep antarmuka</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-amber-800">
                    Ilustrasi
                  </span>
                </div>
                <div className="relative mt-3 overflow-hidden rounded-2xl border border-blue-100 bg-[#e8f0ed]">
                  <svg
                    viewBox="0 0 640 410"
                    role="img"
                    aria-label="Ilustrasi peta konseptual dengan lapisan wilayah, jalan, dan titik informasi"
                    className="h-auto w-full"
                  >
                    <defs>
                      <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
                        <path d="M 36 0 L 0 0 0 36" fill="none" stroke="#cbd8d3" strokeWidth="1" />
                      </pattern>
                      <linearGradient id="terrain" x1="0" x2="1" y1="0" y2="1">
                        <stop offset="0" stopColor="#e9f1eb" />
                        <stop offset="1" stopColor="#d9e8e4" />
                      </linearGradient>
                    </defs>
                    <rect width="640" height="410" fill="url(#terrain)" />
                    <rect width="640" height="410" fill="url(#grid)" />
                    <path d="M0 278 C100 238 120 310 204 272 S325 217 394 250 534 312 640 236" fill="none" stroke="#b8d5e6" strokeWidth="34" opacity=".8" />
                    <path d="M0 278 C100 238 120 310 204 272 S325 217 394 250 534 312 640 236" fill="none" stroke="#f8fcff" strokeWidth="17" />
                    <path d="M67 0 C105 90 170 105 205 183 S273 278 311 410" fill="none" stroke="#fff" strokeWidth="12" />
                    <path d="M67 0 C105 90 170 105 205 183 S273 278 311 410" fill="none" stroke="#d7a85d" strokeWidth="3" />
                    <path d="M440 0 C400 82 454 114 421 169 S389 284 458 410" fill="none" stroke="#fff" strokeWidth="10" />
                    <path d="M440 0 C400 82 454 114 421 169 S389 284 458 410" fill="none" stroke="#d7a85d" strokeWidth="3" />
                    <path d="M0 114 C128 132 190 90 290 112 S487 172 640 116" fill="none" stroke="#fff" strokeWidth="8" />
                    <path d="M0 114 C128 132 190 90 290 112 S487 172 640 116" fill="none" stroke="#d7a85d" strokeWidth="2" />
                    <path d="M126 238 C172 187 237 169 296 187 S389 247 481 203" fill="none" stroke="#2563eb" strokeWidth="7" strokeLinecap="round" strokeDasharray="2 13" />
                    <path d="M133 237 C173 203 216 181 267 183" fill="none" stroke="#10b981" strokeWidth="7" strokeLinecap="round" />
                    <circle cx="128" cy="241" r="13" fill="#101d35" stroke="white" strokeWidth="5" />
                    <circle cx="481" cy="203" r="16" fill="#2563eb" stroke="white" strokeWidth="6" />
                    <circle className="map-marker-float" cx="360" cy="112" r="12" fill="#f97316" stroke="white" strokeWidth="5" />
                    <circle cx="314" cy="283" r="10" fill="#10b981" stroke="white" strokeWidth="5" />
                    <g fill="#64748b" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="600">
                      <text x="76" y="215">Posko respons</text>
                      <text x="459" y="178">Lokasi tujuan</text>
                      <text x="375" y="108">Kejadian</text>
                      <text x="328" y="300">Fasilitas publik</text>
                    </g>
                  </svg>
                  <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/80 bg-white/90 p-3 shadow-lg backdrop-blur-sm">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Lapisan informasi konseptual
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[10px] font-semibold text-slate-700">
                      <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-orange-500" />Kejadian</span>
                      <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-500" />Fasilitas</span>
                      <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-blue-600" />Rute</span>
                    </div>
                  </div>
                </div>
                <p className="px-1 pt-3 text-[10px] leading-4 text-slate-500">
                  Visual ini hanya ilustrasi produk, bukan peta operasional atau data kejadian aktual.
                </p>
              </div>
              <div className="absolute -left-4 top-20 hidden items-center gap-2 rounded-xl border border-white/70 bg-white px-3 py-2.5 shadow-xl sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[10px] font-bold text-slate-800">Informasi terverifikasi</span>
                  <span className="block text-[9px] text-slate-500">Status ditampilkan dengan jelas</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="tentang" data-scroll-section className="landing-awareness-section scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Geographic awareness</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                Informasi terpadu untuk keputusan di lapangan.
              </h2>
              <p className="mt-5 text-base leading-7 text-slate-600">
                Saat bencana, informasi kejadian, kondisi akses jalan, dan lokasi fasilitas sering
                berasal dari sumber yang berbeda. Laporan lapangan juga dapat belum lengkap atau
                belum diverifikasi. Petugas membutuhkan gambaran yang membantu memahami konteks,
                bukan klaim kepastian yang tidak didukung data.
              </p>
              <p className="mt-4 text-base leading-7 text-slate-600">
                GEOCHAIN menyajikan data geografis, laporan kondisi akses, dan informasi rute dalam
                satu alur. Status serta sumber data ditampilkan agar pengguna dapat menilai
                informasi sebelum mengambil keputusan.
              </p>
              <a
                href="#fitur"
                className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-700 transition hover:gap-3 hover:text-blue-900"
              >
                Kenali kapabilitas GEOCHAIN <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="relative overflow-hidden rounded-[1.75rem] border border-blue-100 bg-gradient-to-br from-[#EAF3FF] via-white to-[#F5F8FC] p-5 shadow-lg shadow-blue-900/5 sm:p-8">
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-blue-700">
                      Geographic intelligence
                    </p>
                    <h3 className="mt-2 text-xl font-extrabold text-[#101D35] sm:text-2xl">
                      Baca konteks, bukan hanya titik.
                    </h3>
                  </div>
                  <span className="rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-800">
                    Konseptual
                  </span>
                </div>
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {awarenessLayers.map(({ icon: Icon, title, detail }) => (
                    <div
                      key={title}
                      className="flex items-start gap-3 rounded-xl border border-white bg-white/85 p-4 shadow-sm"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-slate-900">{title}</span>
                        <span className="mt-1 block text-xs leading-5 text-slate-500">{detail}</span>
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-[11px] leading-5 text-slate-500">
                  Ilustrasi kemampuan platform, bukan indikator kejadian aktif atau feed langsung.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="fitur" data-scroll-section className="scroll-mt-20 bg-gradient-to-b from-white via-[#F8FAFD] to-[#EAF3FF] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Core capabilities</p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                  Four capabilities. One clearer picture.
                </h2>
              </div>
              <p className="max-w-lg text-sm leading-6 text-slate-600 md:pb-1">
                Komponen GEOCHAIN menghubungkan konteks kebencanaan dengan kebutuhan akses dan
                infrastruktur respons darurat.
              </p>
            </div>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {features.map(({ number, icon: Icon, title, description, color, surface }) => (
                <article
                  key={number}
                  id={`landing-feature-${number}`}
                  className="group scroll-mt-24 rounded-2xl border border-white bg-white p-5 shadow-sm shadow-blue-900/5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-900/10 sm:p-6"
                >
                  <div className="flex items-center gap-4">
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${surface} ${color} transition-transform duration-200 group-hover:scale-105`}>
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-extrabold tracking-[0.18em] text-blue-700">
                      CAPABILITY {number}
                    </span>
                  </div>
                  <h3 className="mt-6 text-xl font-extrabold tracking-tight text-[#101D35]">
                    {title}
                  </h3>
                  <p className="mt-3 min-h-[5rem] text-sm leading-6 text-slate-600">
                    {description}
                  </p>
                  <a
                    href="#alur-kerja"
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 transition-all group-hover:gap-2.5 hover:text-blue-900"
                  >
                    Explore capability <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="alur-kerja" data-scroll-section className="relative isolate scroll-mt-20 bg-gradient-to-b from-[#F1F5FA] via-[#F8FAFD] to-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-56 bg-[linear-gradient(180deg,rgba(241,245,250,0)_0%,#e8eef7_26%,#8295b0_64%,#101d35_100%)]"
          />
          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Alur kerja</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                Informasi menjadi konteks. Petugas tetap memutuskan.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                GEOCHAIN mengatur alur informasi untuk mendukung penilaian operasional, bukan
                menggantikan arahan komando.
              </p>
            </div>
            <ol className="workflow-step-list relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {workflow.map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="group relative z-10 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm shadow-blue-900/5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700 transition-colors group-hover:bg-blue-700 group-hover:text-white">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-extrabold tracking-[0.16em] text-blue-700">STEP 0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-[#101D35]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="pengguna" data-scroll-section className="relative isolate bg-[#101D35] px-4 py-14 text-white sm:px-6 lg:px-8 after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-40 after:h-56 after:bg-[linear-gradient(180deg,#101d35_0%,#526984_38%,#dce5f1_76%,#f5f7fb_100%)]">
          <div className="relative z-10 mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">Untuk siapa</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Dirancang bersama kebutuhan respons darurat.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-6 text-slate-300">
                Satu konteks geografis bagi tim yang mengoordinasikan penanganan kejadian,
                penilaian akses, dan dukungan logistik.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {audiences.map(({ icon: Icon, title, description }) => (
                <li key={title} className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-4 transition hover:border-blue-300/50 hover:bg-white/10">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-400/15 text-blue-200 transition-colors group-hover:bg-blue-400/25">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">{title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-300">{description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="dampak" data-scroll-section className="bg-gradient-to-b from-white via-[#F8FAFD] to-[#EAF3FF] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:items-end lg:gap-12">
              <div className="max-w-xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Impact through better context</p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                  Support a more informed response.
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Dengan menyajikan sumber, lokasi, dan status informasi secara berdampingan,
                  GEOCHAIN membantu tim membangun pemahaman situasi bersama.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["01", "Situational awareness", "Konteks kejadian dan wilayah lebih mudah ditinjau bersama."],
                  ["02", "Road-access assessment", "Laporan kondisi jalan terlihat dengan status verifikasinya."],
                  ["03", "Route planning context", "Informasi rute dan fasilitas mendukung pertimbangan petugas."],
                ].map(([number, title, text]) => (
                  <article key={number} className="group rounded-2xl border border-white bg-white p-5 shadow-sm shadow-blue-900/5 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[11px] font-extrabold tracking-widest text-blue-700">{number}</span>
                    <h3 className="mt-4 text-sm font-bold text-[#101D35]">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="relative mt-12 overflow-hidden rounded-[1.75rem] bg-gradient-to-r from-[#101D35] via-[#174783] to-[#2563EB] p-6 text-white shadow-xl shadow-blue-900/15 sm:p-8 lg:p-10">
              <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                <div className="max-w-2xl">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">GEOCHAIN Operational Platform</p>
                  <h3 className="mt-2 text-2xl font-extrabold sm:text-3xl">Bring geographic context to the response.</h3>
                  <p className="mt-2 text-sm leading-6 text-blue-100">
                    Akses ruang operasional menggunakan akun petugas yang dikelola server.
                  </p>
                </div>
                <Link href="/login" className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101D35] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Login Petugas <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer id="sumber-data" data-scroll-section className="scroll-mt-20 bg-[#101D35] px-4 py-10 text-white sm:px-6 lg:px-8 lg:py-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-extrabold tracking-[0.12em] text-white">GEOCHAIN</span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-5 text-slate-300">
                Geological Hazard &amp; Community Infrastructure Impact Intelligence. Platform
                pendukung keputusan akses dan respons darurat berbasis konteks geografis.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200">Sumber data</h3>
              <p className="mt-3 text-xs leading-5 text-slate-300">
                MAGMA Indonesia / PVMBG dan OpenStreetMap / Overpass jika layanan tersedia.
                Sumber, lisensi, dan atribusi ditampilkan pada data operasional.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200">Contact &amp; team</h3>
              <p className="mt-3 text-xs leading-5 text-slate-300">
                Melpi · Frontend &amp; UI/UX
                <br />
                Adnan · Backend &amp; API
                <br />
                Yuli · GIS &amp; logika spasial
              </p>
            </div>
          </div>
          <div className="mt-8 border-t border-white/15 pt-5 text-[11px] leading-5 text-slate-300">
            <p>
              GEOCHAIN adalah sistem pendukung keputusan, bukan kanal peringatan resmi dan bukan
              pengganti arahan petugas. Kondisi akses perlu diverifikasi; kedekatan terhadap
              kejadian bukan bukti jalan rusak. Tidak ada rute yang dijamin 100% aman.
            </p>
            <p className="mt-2">© {new Date().getFullYear()} GEOCHAIN · From Hazard Intelligence to Emergency Action.</p>
          </div>
        </div>
      </footer>
      <LandingSectionIndicator />
    </div>
  );
}
