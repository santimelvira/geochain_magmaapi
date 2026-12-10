"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { VOLCANO_LEVEL_MAP } from "@/constants/attribution";
import type {
  DataAttribution,
  HazardFeedPayload,
  OsmFacilitiesPayload,
  RoadConditionReport,
} from "@/types";

export default function DashboardPage() {
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[]>([]);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [magmaRes, repRes, osmRes] = await Promise.all([
        fetch("/api/magma", { cache: "no-store" }),
        fetch("/api/reports", { cache: "no-store" }),
        fetch("/api/osm?studyAreaId=merapi-diy-jateng", { cache: "no-store" }),
      ]);

      const magmaJson = await magmaRes.json();
      if (magmaJson.success && magmaJson.data) {
        setFeed(magmaJson.data);
        setAttribution(magmaJson.attribution ?? null);
      } else {
        setError(magmaJson.error || "Gagal memuat data resmi MAGMA.");
      }

      const repJson = await repRes.json();
      if (repJson.success && Array.isArray(repJson.data)) {
        setReports(repJson.data);
      }

      const osmJson = await osmRes.json();
      if (osmJson.success && osmJson.data) {
        setOsm(osmJson.data);
      }
    } catch {
      setError("Tidak dapat terhubung ke API backend GEOCHAIN.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const elevatedVolcanoes =
    feed?.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2) ?? [];
  const verifiedClosures = reports.filter((r) => r.status === "Verified");
  const pendingReports = reports.filter(
    (r) => r.status === "Pending" || r.status === "Needs Confirmation"
  );
  const exposedFacilities =
    osm?.facilities.filter(
      (f) => f.exposureLevel === "high_proximity" || f.exposureLevel === "watch"
    ) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Komando Tanggap Darurat
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan kejadian geologi resmi MAGMA Indonesia, keterpaparan fasilitas vital,
            status akses jalan terverifikasi, serta kesiapan rute evakuasi dan distribusi bantuan.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang Data
        </button>
      </div>

      <AttributionBanner attribution={attribution} />

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Gunung Api Level II–IV</span>
            <Activity className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {loading ? "—" : elevatedVolcanoes.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Dari {feed?.volcanoes.length ?? 0} gunung api terpantau MAGMA
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Kejadian Terkini (VEN / Gempa / Longsor)</span>
            <AlertTriangle className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {loading
              ? "—"
              : (feed?.eruptions.length ?? 0) +
                (feed?.earthquakes.length ?? 0) +
                (feed?.groundMovements.length ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {feed?.eruptions.length ?? 0} letusan · {feed?.earthquakes.length ?? 0} gempa ·{" "}
            {feed?.groundMovements.length ?? 0} gerakan tanah
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Penutupan Jalan Terverifikasi</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{verifiedClosures.length}</div>
          <p className="mt-1 text-xs text-slate-500">
            {pendingReports.length} laporan menunggu verifikasi Pusdalops
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Fasilitas Vital Area Studi</span>
            <Building2 className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">
            {osm?.facilities.length ?? 0}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {exposedFacilities.length} dalam zona proksimitas (indikatif)
          </p>
        </div>
      </div>

      {/* Quick Action Modules */}
      <div className="grid gap-4 md:grid-cols-3">
        <Link
          href="/map"
          className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-400 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <MapIcon className="h-6 w-6 text-blue-600" />
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Peta GIS &amp; Cek KRB Resmi
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Visualisasi kejadian MAGMA, fasilitas vital OSM, hambatan jalan, serta klik titik
            peta untuk cek zona KRB resmi PVMBG.
          </p>
        </Link>

        <Link
          href="/georoute"
          className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-teal-500 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <Navigation className="h-6 w-6 text-teal-600" />
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            GeoRoute Evakuasi &amp; Logistik
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Rencanakan rute armada evakuasi, ambulans, dan distribusi bantuan dengan evaluasi
            penutupan jalan terverifikasi.
          </p>
        </Link>

        <Link
          href="/verification"
          className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-amber-500 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <ShieldAlert className="h-6 w-6 text-amber-600" />
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-amber-600" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">
            Antrean Verifikasi Akses Jalan
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Tinjau laporan petugas lapangan dan tetapkan status Verified sebelum dipakai pada
            penghindaran rute otomatis.
          </p>
        </Link>
      </div>

      {/* Ringkasan Tingkat Aktivitas Gunung Api Resmi */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Ringkasan Tingkat Aktivitas Gunung Api (Resmi MAGMA)
            </h2>
            <Link href="/hazards" className="text-xs font-medium text-blue-700 hover:underline">
              Lihat Semua →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {(feed?.statusSummary ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">
                {loading ? "Memuat data status gunung api..." : "Data status belum tersedia."}
              </p>
            ) : (
              feed?.statusSummary
                .slice()
                .sort((a, b) => b.level - a.level)
                .map((grp) => {
                  const style = VOLCANO_LEVEL_MAP[grp.level];
                  return (
                    <div
                      key={grp.level}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                            style?.badgeClass ?? "bg-slate-100 text-slate-800"
                          }`}
                        >
                          {grp.status}
                        </span>
                        <span className="text-xs font-bold text-slate-700">
                          {grp.jumlah} Gunung Api
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 line-clamp-2">
                        {grp.daftar_gunungapi.join(", ")}
                      </p>
                    </div>
                  );
                })
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Status Laporan Kondisi Jalan Terbaru
            </h2>
            <Link
              href="/geotrust/report"
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              + Catat Kondisi Jalan
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {reports.slice(0, 5).map((rep) => (
              <div
                key={rep.id}
                className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{rep.roadName}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                      rep.status === "Verified"
                        ? "bg-red-100 text-red-800"
                        : rep.status === "Pending" || rep.status === "Needs Confirmation"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {rep.status}
                  </span>
                </div>
                <p className="mt-1 text-slate-600 line-clamp-2">{rep.description}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {rep.reportedBy.agency} · Radius terdampak ~{rep.affectedRadiusM} m
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
