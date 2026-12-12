"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Eye, Lock, MapPin, Send, X } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { MapSkeleton, Skeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { ScenarioDataBadge } from "@/components/shared/ScenarioDataBadge";
import { isScenarioReport } from "@/utils/reportData";
import { ROAD_CATEGORY_LABELS, STUDY_AREA_PRESETS } from "@/constants/attribution";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type {
  Coordinate,
  RoadConditionReport,
  RoadReportCategory,
  RoadReportSeverity,
  SessionUser,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => (
    <MapSkeleton className="h-[230px]" label="Memuat pemilih titik peta" />
  ),
});

type ReportTimeFilter = "all" | "24h" | "7d" | "30d";

function formatReportedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

export default function GeoTrustReportPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [roadName, setRoadName] = useState("");
  const [category, setCategory] = useState<RoadReportCategory>("road_closed");
  const [severity, setSeverity] = useState<RoadReportSeverity>("high");
  const [lat, setLat] = useState(-7.6592);
  const [lng, setLng] = useState(110.3725);
  const [affectedRadiusM, setAffectedRadiusM] = useState(300);
  const [validHours, setValidHours] = useState(12);
  const [description, setDescription] = useState("");

  const [reports, setReports] = useState<RoadConditionReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState<ReportTimeFilter>("all");
  const [timeFilterAnchor, setTimeFilterAnchor] = useState<number | null>(null);
  const [newReportIds, setNewReportIds] = useState<string[]>([]);
  const [selectedReport, setSelectedReport] = useState<RoadConditionReport | null>(null);

  const fetchReports = useCallback(async () => {
    const repRes = await fetch("/api/reports", { cache: "no-store" });
    const repJson = await repRes.json();
    if (!repRes.ok || !repJson.success) {
      throw new Error(repJson.error || "Gagal memuat laporan kondisi jalan.");
    }
    return repJson.data as RoadConditionReport[];
  }, []);

  const fetchSession = useCallback(async () => {
    const response = await fetch("/api/auth/login", { cache: "no-store" });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Gagal memeriksa sesi petugas.");
    return (json.data?.user ?? null) as SessionUser | null;
  }, []);

  async function loadReports() {
    setReportsLoading(true);
    setReportsError(null);
    try {
      setReports(await fetchReports());
    } catch (error) {
      setReportsError(error instanceof Error ? error.message : "Gagal memuat laporan GeoTrust.");
    } finally {
      setReportsLoading(false);
    }
  }

  async function loadSession() {
    setSessionLoading(true);
    setSessionError(null);
    try {
      setUser(await fetchSession());
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : "Gagal memeriksa sesi petugas.");
    } finally {
      setSessionLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    void fetchReports()
      .then((data) => {
        if (active) {
          setReports(data);
          setReportsError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setReportsError(error instanceof Error ? error.message : "Gagal memuat laporan GeoTrust.");
        }
      })
      .finally(() => {
        if (active) setReportsLoading(false);
      });
    void fetchSession()
      .then((sessionUser) => {
        if (active) {
          setUser(sessionUser);
          setSessionError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSessionError(error instanceof Error ? error.message : "Gagal memeriksa sesi petugas.");
        }
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchReports, fetchSession]);

  useEffect(() => {
    if (!selectedReport) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setSelectedReport(null);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedReport]);

  function handlePickCoord(coord: Coordinate) {
    setLat(coord.lat);
    setLng(coord.lng);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadName,
          category,
          severity,
          coordinate: { lat: Number(lat), lng: Number(lng) },
          affectedRadiusM: Number(affectedRadiusM),
          validHours: Number(validHours),
          description,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setMessage({ type: "err", text: json.error || "Gagal mengirim laporan." });
      } else {
        const createdId =
          typeof json.data?.id === "string" ? json.data.id : null;
        if (createdId) {
          setNewReportIds((current) => [createdId, ...current.filter((id) => id !== createdId)]);
        }
        setMessage({
          type: "ok",
          text: `Laporan berhasil disimpan dengan status "${json.data.status}" dan masuk ke antrean Verifikasi Pusdalops.`,
        });
        setRoadName("");
        setDescription("");
        await loadReports();
      }
    } catch {
      setMessage({ type: "err", text: "Kesalahan jaringan saat mengirim laporan." });
    } finally {
      setSubmitting(false);
    }
  }

  const filterDurationMs =
    timeFilter === "24h"
      ? 24 * 60 * 60 * 1000
      : timeFilter === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : timeFilter === "30d"
          ? 30 * 24 * 60 * 60 * 1000
          : null;
  const cutoffMs =
    filterDurationMs !== null && timeFilterAnchor !== null
      ? timeFilterAnchor - filterDurationMs
      : null;
  const visibleReports = reports
    .filter((report) => categoryFilter === "all" || report.category === categoryFilter)
    .filter((report) => {
      if (cutoffMs === null) return true;
      const reportedAt = new Date(report.reportedAt).getTime();
      return Number.isFinite(reportedAt) && reportedAt >= cutoffMs;
    })
    .sort(
      (a, b) =>
        new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
    );
  const visibleNewCount = visibleReports.filter((report) =>
    newReportIds.includes(report.id)
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Laporan Kondisi Jalan"
        title="GeoTrust — Pelaporan Hambatan &amp; Kerusakan Jalan"
        description={
          <>
            Khusus petugas lapangan BPBD/SAR/Dinas. Klik titik pada peta untuk menandai lokasi jalan
            rusak atau tertutup; laporan baru berstatus <strong>Pending</strong> sebelum diverifikasi
            Pusdalops.
          </>
        }
      />

      {sessionLoading ? (
        <div role="status" aria-label="Memeriksa sesi petugas" aria-busy="true" className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="sr-only">Memeriksa sesi petugas</span>
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : sessionError ? (
        <ErrorState
          title="Status sesi tidak dapat diperiksa"
          description={sessionError}
          onRetry={() => void loadSession()}
        />
      ) : user ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          <span className="inline-flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            Terautentikasi sebagai <strong>{user.name}</strong> ({user.agency})
          </span>
          {user.role === "verifier" && (
            <Link href="/verification" className="font-bold text-emerald-800 underline">
              Buka Panel Verifikasi →
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Anda belum masuk. Pengiriman laporan kondisi jalan memerlukan akun{" "}
              <strong>Petugas</strong> atau <strong>Verifikator</strong>.
            </span>
          </div>
          <Link
            href="/login?next=/geotrust/report"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Login Petugas →
          </Link>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Form Kondisi Akses Jalan</h2>
            <div className="flex gap-1.5">
              {STUDY_AREA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setLat(p.center.lat);
                    setLng(p.center.lng);
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 hover:bg-slate-100"
                >
                  {p.name.split(" ")[1]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Pilih Titik Lokasi di Peta (Klik Peta)
            </label>
            <div className="mt-1.5">
              <GeoChainMap
                center={{ lat, lng }}
                zoom={12}
                reports={reports}
                selectedOrigin={{ lat, lng }}
                onMapClick={handlePickCoord}
                heightClass="h-[230px]"
                showRouteLegend={false}
              />
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <MapPin className="h-3 w-3" /> Koordinat terpilih: <code>{lat}</code>,{" "}
              <code>{lng}</code>
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Ruas Jalan / Jembatan
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              placeholder="Contoh: Jl. Raya Pakem – Cangkringan KM 19"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Jenis Hambatan</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RoadReportCategory)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                {Object.entries(ROAD_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tingkat Kerusakan
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RoadReportSeverity)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="low">Rendah (Masih Dapat Dilalui Pelan)</option>
                <option value="medium">Sedang (Terbatas Kendaraan Tertentu)</option>
                <option value="high">Tinggi (Sulit Dilalui Armada)</option>
                <option value="critical">Kritis / Putus Total</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Radius Terdampak (meter)
              </label>
              <input
                type="number"
                min={50}
                max={5000}
                value={affectedRadiusM}
                onChange={(e) => setAffectedRadiusM(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Masa Berlaku Laporan (jam)
              </label>
              <input
                type="number"
                min={1}
                max={72}
                value={validHours}
                onChange={(e) => setValidHours(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Catatan Kondisi Lapangan
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi badan jalan, hambatan bagi truk bantuan/ambulans, dan patokan lokasi..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          {message && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                message.type === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {message.text}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {submitting ? "Menyimpan Laporan..." : "Kirim Laporan ke Antrean Verifikasi"}
          </button>
        </form>

        <section className="space-y-3 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm shadow-blue-900/5 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#101D35]">
                Laporan Kondisi Jalan ({visibleReports.length})
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Laporan belum terverifikasi adalah informasi lapangan, bukan penutupan terkonfirmasi.
              </p>
            </div>
            {visibleNewCount > 0 && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-800">
                {visibleNewCount} baru sesi ini
              </span>
            )}
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] font-semibold text-slate-600">
              Kategori
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="all">Semua kategori</option>
                {Object.entries(ROAD_CATEGORY_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-600">
              Waktu laporan
              <select
                value={timeFilter}
                onChange={(event) => {
                  const nextFilter = event.target.value as ReportTimeFilter;
                  setTimeFilter(nextFilter);
                  setTimeFilterAnchor(nextFilter === "all" ? null : Date.now());
                }}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="all">Semua waktu</option>
                <option value="24h">24 jam terakhir</option>
                <option value="7d">7 hari terakhir</option>
                <option value="30d">30 hari terakhir</option>
              </select>
            </label>
          </div>

          <div className="space-y-3">
            {reportsError && (
              <ErrorState
                title="Laporan tidak dapat dimuat"
                description={reportsError}
                onRetry={() => void loadReports()}
              />
            )}
            {reportsLoading ? (
              <TableSkeleton rows={4} />
            ) : reports.length === 0 && !reportsError ? (
              <EmptyState title="Belum ada laporan kondisi jalan" />
            ) : visibleReports.length === 0 && !reportsError ? (
              <EmptyState
                title="Tidak ada laporan yang cocok"
                description="Coba ubah kategori atau rentang waktu yang dipilih."
              />
            ) : visibleReports.map((rep) => (
              <div
                key={rep.id}
                className={`rounded-xl border p-3.5 text-xs transition-colors ${
                  newReportIds.includes(rep.id)
                    ? "border-blue-200 bg-blue-50/60"
                    : "border-blue-100 bg-slate-50/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#101D35]">{rep.roadName}</span>
                      {isScenarioReport(rep) && <ScenarioDataBadge />}
                      {newReportIds.includes(rep.id) && (
                        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                          Baru
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-600">
                      {ROAD_CATEGORY_LABELS[rep.category] ?? rep.category} · Radius {rep.affectedRadiusM} m
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {rep.reportedBy.name} · {rep.reportedBy.agency}
                    </p>
                  </div>
                  <StatusBadge status={rep.status} />
                </div>

                <p className="mt-2 leading-relaxed text-slate-700">{rep.description}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-blue-100 pt-2">
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                    <Clock3 className="h-3 w-3" />
                    {formatReportedAt(rep.reportedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedReport(rep)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detail
                  </button>
                </div>

                {rep.magmaContext && (
                  <p className="mt-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                    <strong>Konteks MAGMA:</strong> {rep.magmaContext.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {selectedReport && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#101D35]/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReport(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-detail-title"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-blue-100 bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700">
                  Detail Laporan GeoTrust
                </p>
                <h2 id="report-detail-title" className="mt-1 text-lg font-bold text-[#101D35]">
                  {selectedReport.roadName}
                </h2>
                {isScenarioReport(selectedReport) && (
                  <div className="mt-2">
                    <ScenarioDataBadge />
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label="Tutup detail laporan"
                onClick={() => setSelectedReport(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedReport.status} />
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">
                {ROAD_CATEGORY_LABELS[selectedReport.category] ?? selectedReport.category}
              </span>
            </div>
            <dl className="mt-4 grid gap-3 rounded-xl bg-[#F5F8FC] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Pelapor</dt>
                <dd className="mt-1 font-semibold text-[#101D35]">{selectedReport.reportedBy.name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Instansi / tim</dt>
                <dd className="mt-1 font-semibold text-[#101D35]">{selectedReport.reportedBy.agency}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Waktu laporan</dt>
                <dd className="mt-1 inline-flex items-center gap-1 font-semibold text-[#101D35]">
                  <CalendarDays className="h-3.5 w-3.5 text-blue-600" />
                  {formatReportedAt(selectedReport.reportedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Koordinat</dt>
                <dd className="mt-1 font-mono font-semibold text-[#101D35]">
                  {selectedReport.coordinate.lat.toFixed(5)}, {selectedReport.coordinate.lng.toFixed(5)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tingkat keparahan</dt>
                <dd className="mt-1 font-semibold capitalize text-[#101D35]">{selectedReport.severity}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Radius terdampak</dt>
                <dd className="mt-1 font-semibold text-[#101D35]">{selectedReport.affectedRadiusM} m</dd>
              </div>
            </dl>
            <div className="mt-4">
              <h3 className="text-xs font-bold text-[#101D35]">Deskripsi kondisi</h3>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                {selectedReport.description}
              </p>
            </div>
            {selectedReport.auditTrail.length > 0 && (
              <div className="mt-4 border-t border-blue-100 pt-4">
                <h3 className="text-xs font-bold text-[#101D35]">Riwayat verifikasi</h3>
                <ol className="mt-2 space-y-3">
                  {selectedReport.auditTrail.map((entry, index) => (
                    <li key={`${entry.at}-${index}`} className="rounded-xl border border-blue-100 bg-white p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={entry.toStatus} />
                        <span className="text-[10px] text-slate-500">{formatReportedAt(entry.at)}</span>
                      </div>
                      <p className="mt-2 text-slate-700">{entry.note}</p>
                      <p className="mt-1 text-[10px] text-slate-500">{entry.actorName} · {entry.actorAgency}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
