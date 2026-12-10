"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  Lock,
  Map as MapIcon,
  Navigation,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import type { DataAttribution, HazardFeedPayload, RoadConditionReport } from "@/types";

export default function LandingPage() {
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/magma", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/reports", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([m, rep]) => {
        if (m.success) {
          setFeed(m.data);
          setAttribution(m.attribution ?? null);
        }
        if (rep.success && Array.isArray(rep.data)) {
          setReports(rep.data);
        }
      })
      .catch(() => {});
  }, []);

  const elevatedVolcanoes =
    feed?.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2).length ?? null;
  const verifiedClosures = reports.filter((r) => r.status === "Verified").length;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 p-6 text-white shadow-sm sm:p-10">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
            <Compass className="h-3.5 w-3.5" />
            Sistem Pendukung Keputusan Tanggap Darurat Geologi
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
            Dari Informasi Bencana Geologi Menuju{" "}
            <span className="text-amber-400">Aksi Evakuasi &amp; Distribusi Bantuan</span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            <strong>GEOCHAIN</strong> membantu BPBD, tim SAR, layanan ambulans medis, dan armada
            logistik memadukan data resmi <strong>MAGMA Indonesia (PVMBG)</strong>, fasilitas
            publik OpenStreetMap, serta verifikasi penutupan jalan untuk memilih rute tercepat yang
            bebas dari jalur rusak.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/georoute"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-400 sm:text-sm"
            >
              <Navigation className="h-4 w-4" />
              Rencanakan Rute Darurat
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700 sm:text-sm"
            >
              <LayoutDashboard className="h-4 w-4" />
              Buka Dashboard Komando
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white sm:text-sm"
            >
              <Lock className="h-4 w-4" />
              Portal Petugas &amp; Verifikator
            </Link>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-slate-800 pt-6 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-900/70 p-3.5 ring-1 ring-slate-800">
            <div className="text-[11px] text-slate-400">Gunung Api Terpantau</div>
            <div className="mt-1 text-xl font-bold text-white">
              {feed ? feed.volcanoes.length : "—"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-3.5 ring-1 ring-slate-800">
            <div className="text-[11px] text-slate-400">Status Waspada – Awas</div>
            <div className="mt-1 text-xl font-bold text-amber-400">
              {elevatedVolcanoes !== null ? elevatedVolcanoes : "—"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-3.5 ring-1 ring-slate-800">
            <div className="text-[11px] text-slate-400">Kejadian VEN / Gempa / Longsor</div>
            <div className="mt-1 text-xl font-bold text-white">
              {feed
                ? feed.eruptions.length + feed.earthquakes.length + feed.groundMovements.length
                : "—"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/70 p-3.5 ring-1 ring-slate-800">
            <div className="text-[11px] text-slate-400">Hambatan Jalan Terverifikasi</div>
            <div className="mt-1 text-xl font-bold text-emerald-400">{verifiedClosures}</div>
          </div>
        </div>
      </section>

      <AttributionBanner attribution={attribution} />

      {/* 4 Pilar Operasional */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Alur Operasi Terpadu Stakeholder</h2>
          <span className="text-xs text-slate-500">BNPB/BPBD · SAR · Dinkes · Dinas Logistik</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/hazards"
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-xs"
          >
            <Activity className="h-6 w-6 text-orange-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">1. Hazard Monitor Resmi</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Status gunung api Level I–IV, laporan letusan (VEN), kajian gempa bumi, dan gerakan
              tanah langsung dari API MAGMA Indonesia.
            </p>
          </Link>

          <Link
            href="/map"
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-xs"
          >
            <MapIcon className="h-6 w-6 text-blue-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">2. Peta GIS &amp; Cek KRB</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Pemetaan RS, puskesmas, dan posko dari OpenStreetMap disertai klik titik peta untuk
              memeriksa poligon KRB resmi PVMBG.
            </p>
          </Link>

          <Link
            href="/verification"
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-xs"
          >
            <ShieldAlert className="h-6 w-6 text-amber-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">3. Verifikasi Kondisi Jalan</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Petugas lapangan mencatat jalan tertutup/rusak; Pusdalops memverifikasi sebelum
              dipakai sebagai dasar pengalihan armada.
            </p>
          </Link>

          <Link
            href="/georoute"
            className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-xs"
          >
            <Truck className="h-6 w-6 text-emerald-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">4. Rute Evakuasi &amp; Bantuan</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Membandingkan secara visual rute tercepat bebas hambatan terhadap jalur langsung yang
              terdampak kerusakan jalan.
            </p>
          </Link>
        </div>
      </section>

      {/* Panduan Visual Pembeda Rute */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900">
          Standar Visual Pembeda Rute &amp; Hambatan pada Peta GEOCHAIN
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Dirancang agar operator lapangan dapat membedakan jalur aman vs jalur rusak dalam sekali
          pandang saat kondisi darurat:
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-block h-2 w-10 rounded-full bg-emerald-600" />
              <span className="text-xs font-bold text-emerald-950">Rute Tercepat (Utama)</span>
            </div>
            <p className="mt-1.5 text-[11px] text-emerald-900/80">
              Garis hijau zamrud tebal utuh — rute tercepat menuju tujuan yang tidak memotong
              penutupan jalan terverifikasi.
            </p>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-block w-10 border-t-4 border-dashed border-blue-600" />
              <span className="text-xs font-bold text-blue-950">Rute Alternatif Cadangan</span>
            </div>
            <p className="mt-1.5 text-[11px] text-blue-900/80">
              Garis biru putus-putus panjang — opsi koridor cadangan bebas hambatan terverifikasi
              bila jalur utama padat.
            </p>
          </div>

          <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
            <div className="flex items-center gap-2.5">
              <span className="inline-block w-10 border-t-4 border-dotted border-red-600" />
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                ✕
              </span>
              <span className="text-xs font-bold text-red-950">Jalur Rusak / Terblokir</span>
            </div>
            <p className="mt-1.5 text-[11px] text-red-900/80">
              Garis merah titik-titik dengan penanda silang (✕) — memotong jalan rusak/tertutup
              terverifikasi dan wajib dihindari armada.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
