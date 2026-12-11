import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Building2,
  Check,
  Compass,
  Map,
  Navigation,
  Radio,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { LandingSectionIndicator } from "@/components/landing/LandingSectionIndicator";

const features = [
  {
    number: "01",
    icon: Activity,
    title: "Pemantauan Bencana",
    description:
      "Satukan informasi kejadian geologi dari sumber resmi dengan konteks geografis dan atribusi yang jelas.",
    color: "text-orange-600",
    surface: "bg-orange-50",
  },
  {
    number: "02",
    icon: Building2,
    title: "Pemetaan Infrastruktur",
    description:
      "Temukan fasilitas publik yang relevan untuk mendukung respons dan perencanaan distribusi bantuan.",
    color: "text-violet-700",
    surface: "bg-violet-50",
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
    icon: Navigation,
    title: "GeoRoute",
    description:
      "Tinjau rute dan alternatif yang tersedia, beserta peringatan akses dan dasar rekomendasinya.",
    color: "text-blue-700",
    surface: "bg-blue-50",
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

const audiences = [
  "BNPB / BPBD",
  "Pemadam kebakaran",
  "Tim SAR",
  "Ambulans & layanan medis",
  "Instansi tanggap darurat",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#F5F7FB] text-slate-900">
      <header className="relative z-10 border-b border-slate-200/80 bg-white/95">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3" aria-label="GEOCHAIN, beranda">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101D35] text-white shadow-sm">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-extrabold tracking-[0.14em] text-[#101D35]">
                GEOCHAIN
              </span>
              <span className="block text-[9px] font-semibold tracking-[0.12em] text-slate-500">
                EMERGENCY ACCESS INTELLIGENCE
              </span>
            </span>
          </Link>
          <nav aria-label="Navigasi landing page" className="hidden items-center gap-7 md:flex">
            <a href="#tentang" className="text-sm font-medium text-slate-600 hover:text-blue-700">
              Tentang
            </a>
            <a href="#fitur" className="text-sm font-medium text-slate-600 hover:text-blue-700">
              Fitur
            </a>
            <a href="#alur-kerja" className="text-sm font-medium text-slate-600 hover:text-blue-700">
              Alur kerja
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Login Petugas <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2.5 text-sm font-semibold text-white md:hidden"
          >
            Login <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        <section id="hero" data-scroll-section className="relative isolate bg-gradient-to-b from-[#F5F7FB] via-[#F8FAFD] to-white">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-36 -top-56 h-[36rem] w-[36rem] rounded-full bg-blue-100/70 blur-3xl" />
            <div className="absolute -bottom-48 left-[-10rem] h-[28rem] w-[28rem] rounded-full bg-cyan-100/60 blur-3xl" />
          </div>
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-blue-900 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                PLATFORM GIS PENDUKUNG TANGGAP DARURAT
              </div>
              <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#101D35] sm:text-5xl lg:text-[3.6rem]">
                From Hazard Intelligence to{" "}
                <span className="text-blue-700">Emergency Action.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
                GEOCHAIN membantu petugas memahami informasi bencana, kondisi akses, dan
                infrastruktur dalam konteks geografis—agar keputusan respons dapat dibuat dengan
                informasi yang lebih terpadu.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/login"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Login ke GEOCHAIN <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#fitur"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#101D35] transition hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Jelajahi platform <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Sumber data transparan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Status laporan dibedakan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Dirancang untuk petugas
                </span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[560px]">
              <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-blue-200/60 to-cyan-100/40 blur-xl" />
              <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl shadow-slate-900/10 sm:p-4">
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
                <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-[#e8f0ed]">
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
                    <circle cx="360" cy="112" r="12" fill="#f97316" stroke="white" strokeWidth="5" />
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
              <div className="absolute -left-5 top-24 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg sm:flex">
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

        <section id="tentang" data-scroll-section className="scroll-mt-20 bg-white px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-20">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Mengapa GEOCHAIN</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                Informasi terpadu untuk keputusan di lapangan.
              </h2>
            </div>
            <div className="space-y-5 text-base leading-7 text-slate-600">
              <p>
                Saat bencana, informasi kejadian, kondisi akses jalan, dan lokasi fasilitas sering
                berasal dari sumber yang berbeda. Laporan lapangan juga dapat belum lengkap atau
                belum diverifikasi. Petugas membutuhkan gambaran yang membantu memahami konteks,
                bukan klaim kepastian yang tidak didukung data.
              </p>
              <p>
                GEOCHAIN dirancang sebagai platform <strong className="text-slate-900">emergency route intelligence</strong>:
                menyajikan data geografis, laporan kondisi akses, dan informasi rute dalam satu
                alur. Status serta sumber data ditampilkan agar pengguna dapat menilai informasi
                sebelum mengambil keputusan.
              </p>
            </div>
          </div>
        </section>

        <section id="fitur" data-scroll-section className="scroll-mt-20 bg-gradient-to-b from-white via-[#F8FAFD] to-[#F1F5FA] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Kapabilitas inti</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                Dari pemantauan hingga pertimbangan rute.
              </h2>
              <p className="mt-4 text-base leading-7 text-slate-600">
                Komponen GEOCHAIN menghubungkan konteks kebencanaan dengan kebutuhan akses dan
                infrastruktur respons darurat.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:gap-6">
              {features.map(({ number, icon: Icon, title, description, color, surface }) => (
                <article
                  key={number}
                  id={`landing-feature-${number}`}
                  className="scroll-mt-24 rounded-2xl border border-slate-200/80 bg-white/80 p-6 sm:p-8"
                >
                  <div className="flex items-center gap-4">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${surface} ${color}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold tracking-[0.2em] text-blue-700">
                      FEATURE {number}
                    </span>
                  </div>
                  <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-[#101D35] sm:text-3xl">
                    {title}
                  </h3>
                  <p className="mt-3 max-w-lg text-base leading-7 text-slate-600">
                    {description}
                  </p>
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
            <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {workflow.map(({ icon: Icon, title, text }, index) => (
                <li key={title} className="relative rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101D35] text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-extrabold text-blue-700">0{index + 1}</span>
                  </div>
                  <h3 className="mt-5 text-sm font-bold text-slate-900">{title}</h3>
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
              {audiences.map((audience) => (
                <li key={audience} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/15 text-blue-300">
                    <Siren className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-white">{audience}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="dampak" data-scroll-section className="bg-gradient-to-b from-white via-[#F8FAFD] to-[#F5F7FB] px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">Dampak yang dituju</p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101D35] sm:text-4xl">
                  Membantu respons yang lebih terinformasi.
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Dengan menyajikan sumber, lokasi, dan status informasi secara berdampingan,
                  GEOCHAIN membantu tim membangun pemahaman situasi bersama.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["01", "Kesadaran situasi", "Konteks kejadian dan wilayah lebih mudah ditinjau bersama."],
                  ["02", "Penilaian akses", "Laporan kondisi jalan terlihat dengan status verifikasinya."],
                  ["03", "Keputusan berbasis konteks", "Informasi rute dan fasilitas mendukung pertimbangan petugas."],
                ].map(([number, title, text]) => (
                  <article key={number} className="rounded-2xl border border-slate-200 bg-white p-5">
                    <span className="text-xs font-extrabold tracking-widest text-blue-700">{number}</span>
                    <h3 className="mt-4 text-sm font-bold text-slate-900">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-blue-100 bg-blue-50 p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <h3 className="text-xl font-extrabold text-[#101D35]">Masuk ke ruang operasional GEOCHAIN</h3>
                <p className="mt-1 text-sm text-slate-600">Akses dashboard dengan akun petugas yang dikelola server.</p>
              </div>
              <Link href="/login" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-800">
                Login Petugas <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer id="sumber-data" data-scroll-section className="px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#101D35] text-white">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-sm font-extrabold tracking-[0.12em] text-[#101D35]">GEOCHAIN</span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-5 text-slate-600">
                Geological Hazard &amp; Community Infrastructure Impact Intelligence. Platform
                pendukung keputusan akses dan respons darurat berbasis konteks geografis.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Sumber data</h3>
              <p className="mt-3 text-xs leading-5 text-slate-600">
                MAGMA Indonesia / PVMBG dan OpenStreetMap / Overpass jika layanan tersedia.
                Sumber, lisensi, dan atribusi ditampilkan pada data operasional.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Tim GEOCHAIN</h3>
              <p className="mt-3 text-xs leading-5 text-slate-600">
                Melpi · Frontend &amp; UI/UX
                <br />
                Adnan · Backend &amp; API
                <br />
                Yuli · GIS &amp; logika spasial
              </p>
            </div>
          </div>
          <div className="mt-8 border-t border-slate-200 pt-5 text-[11px] leading-5 text-slate-500">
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
