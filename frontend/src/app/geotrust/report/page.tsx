"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Clock3, Eye, X } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ScenarioDataBadge } from "@/components/shared/ScenarioDataBadge";
import { MapSkeleton, Skeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ROAD_CATEGORY_LABELS, STUDY_AREA_PRESETS } from "@/constants/attribution";
import { isScenarioReport } from "@/utils/reportData";
import type {
  Coordinate,
  RoadConditionReport,
  RoadReportCategory,
  RoadReportSeverity,
  SessionUser,
  VerificationStatus,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => <MapSkeleton className="h-[200px]" label="Memuat pemilih titik peta" />,
});

type ReportTimeFilter = "all" | "24h" | "7d" | "30d";
type FilterTab = "all" | "new_pending" | "verified" | "archived";

function formatReportedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

export default function GeoTrustUnifiedPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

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

  const [filter, setFilter] = useState<FilterTab>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState<ReportTimeFilter>("all");
  const [timeFilterAnchor, setTimeFilterAnchor] = useState<number | null>(null);
  const [newReportIds, setNewReportIds] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<RoadConditionReport | null>(null);

  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fetchReports = useCallback(async () => {
    const repRes = await fetch("/api/reports", { cache: "no-store" });
    const repJson = await repRes.json();
    if (!repRes.ok || !repJson.success) {
      throw new Error(repJson.error || "Gagal memuat laporan kondisi jalan.");
    }
    return (Array.isArray(repJson.data) ? repJson.data : []) as RoadConditionReport[];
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
      setReportsError(
        error instanceof Error ? error.message : "Gagal memuat laporan GeoTrust."
      );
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
      setSessionError(
        error instanceof Error ? error.message : "Gagal memeriksa sesi petugas."
      );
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
          setReportsError(
            error instanceof Error ? error.message : "Gagal memuat laporan GeoTrust."
          );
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
          setSessionError(
            error instanceof Error ? error.message : "Gagal memeriksa sesi petugas."
          );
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

  function handleResetForm() {
    setRoadName("");
    setCategory("road_closed");
    setSeverity("high");
    setAffectedRadiusM(300);
    setValidHours(12);
    setDescription("");
    setMessage(null);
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
        const createdId = typeof json.data?.id === "string" ? json.data.id : null;
        if (createdId) {
          setNewReportIds((current) => [
            createdId,
            ...current.filter((id) => id !== createdId),
          ]);
          setSelectedId(createdId);
        }
        setMessage({
          type: "ok",
          text: `Laporan tersimpan (${json.data.status}). Belum memicu pengalihan rute sebelum diverifikasi.`,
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

  async function handleVerifyAction(reportId: string, toStatus: VerificationStatus) {
    setReviewFeedback(null);
    const note =
      (reviewNotes[reportId] || "").trim() || `Status diperbarui menjadi ${toStatus}.`;
    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId, toStatus, note }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setReviewFeedback({
          type: "err",
          text: json.error || "Gagal memperbarui status laporan.",
        });
      } else {
        setReviewFeedback({
          type: "ok",
          text: `Status laporan ${reportId} diperbarui menjadi "${toStatus}".`,
        });
        setReviewNotes((prev) => ({ ...prev, [reportId]: "" }));
        await loadReports();
      }
    } catch {
      setReviewFeedback({ type: "err", text: "Gagal menghubungi server verifikasi." });
    }
  }

  const pendingNewCount = reports.filter(
    (r) => r.status === "Pending" || r.status === "Needs Confirmation"
  ).length;
  const verifiedCount = reports.filter((r) => r.status === "Verified").length;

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
    .filter((r) => {
      if (filter === "new_pending") {
        return r.status === "Pending" || r.status === "Needs Confirmation";
      }
      if (filter === "verified") return r.status === "Verified";
      if (filter === "archived") return r.status === "Rejected" || r.status === "Expired";
      return true;
    })
    .filter((report) => categoryFilter === "all" || report.category === categoryFilter)
    .filter((report) => {
      if (cutoffMs === null) return true;
      const reportedAt = new Date(report.reportedAt).getTime();
      return Number.isFinite(reportedAt) && reportedAt >= cutoffMs;
    })
    .sort((a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime());

  const visibleNewCount = visibleReports.filter((report) =>
    newReportIds.includes(report.id)
  ).length;
  const canVerify = user?.role === "verifier";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="GeoTrust · Verifikasi Akses Jalan"
        title="GeoTrust — Pelaporan &amp; Pemeriksaan Kondisi Jalan"
        description={
          <>
            Catat hambatan jalan lapangan dan verifikasi statusnya sebelum aktif sebagai
            penghindaran rute <strong>GeoRoute</strong>. Laporan baru berstatus{" "}
            <strong>Pending</strong> sebelum diverifikasi Pusdalops.
          </>
        }
      />

      {sessionLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5">
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : sessionError ? (
        <ErrorState
          title="Status sesi tidak dapat diperiksa"
          description={sessionError}
          onRetry={() => void loadSession()}
        />
      ) : user ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-[#EEF4FC] px-3.5 py-2 text-xs text-[#101D35]">
          <span>
            Sesi aktif: <strong>{user.name}</strong> ({user.agency}) · Peran:{" "}
            <strong className="font-mono uppercase text-[#173B75]">
              {canVerify ? "Verifikator Pusdalops" : "Petugas Lapangan"}
            </strong>
          </span>
          {!canVerify && (
            <Link
              href="/login?next=/geotrust"
              className="font-semibold text-[#2563EB] hover:underline"
            >
              Ganti ke Akun Verifikator
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-950">
          <span>
            Masuk sebagai <strong>Petugas</strong> untuk melapor, atau{" "}
            <strong>Verifikator Pusdalops</strong> untuk mengubah status.
          </span>
          <Link
            href="/login?next=/geotrust"
            className="rounded-md bg-[#101D35] px-3 py-1 font-semibold text-white hover:bg-[#1C3258]"
          >
            Login Petugas
          </Link>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <h2 className="text-sm font-bold text-[#101D35]">Form Laporan Jalan</h2>
            <div className="flex flex-wrap gap-1">
              {STUDY_AREA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setLat(p.center.lat);
                    setLng(p.center.lng);
                  }}
                  className="rounded border border-slate-200 bg-[#F8FAFD] px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-[#EEF4FC]"
                >
                  {p.name.split(" ")[1] ?? p.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <GeoChainMap
                center={{ lat, lng }}
                zoom={12}
                reports={reports}
                selectedOrigin={{ lat, lng }}
                onMapClick={handlePickCoord}
                heightClass="h-[200px]"
                showRouteLegend={false}
              />
            </div>
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              Klik peta untuk koordinat: {lat.toFixed(5)}, {lng.toFixed(5)}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700">
              Nama Jalan / Lokasi
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={roadName}
              onChange={(e) => setRoadName(e.target.value)}
              placeholder="Contoh: Jl. Raya Pakem - Cangkringan KM 19"
              className="mt-1 h-9 w-full rounded-md border border-slate-300 px-3 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RoadReportCategory)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
              >
                {Object.entries(ROAD_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">Keparahan</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RoadReportSeverity)}
                className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
              >
                <option value="low">Rendah</option>
                <option value="medium">Sedang (Terbatas)</option>
                <option value="high">Tinggi (Sulit Dilalui)</option>
                <option value="critical">Kritis (Tertutup Total)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Radius (meter)
              </label>
              <input
                type="number"
                min={50}
                max={5000}
                value={affectedRadiusM}
                onChange={(e) => setAffectedRadiusM(Number(e.target.value))}
                className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Berlaku (jam)
              </label>
              <input
                type="number"
                min={1}
                max={72}
                value={validHours}
                onChange={(e) => setValidHours(Number(e.target.value))}
                className="mt-1 h-8 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700">
              Deskripsi Lapangan
            </label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi jalan, hambatan armada, dan patokan lokasi..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          {message && (
            <div
              className={`rounded-md px-3 py-2 text-xs font-medium ${
                message.type === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {message.text}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || !user}
              className="h-9 flex-1 rounded-md bg-[#2563EB] text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </form>

        <section className="space-y-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <h2 className="text-sm font-bold text-[#101D35]">
                Daftar Laporan ({visibleReports.length})
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Laporan belum terverifikasi adalah informasi lapangan, bukan penutupan terkonfirmasi.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {visibleNewCount > 0 && (
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                  {visibleNewCount} baru sesi ini
                </span>
              )}
              <span className="font-mono text-[11px] text-slate-500">
                {pendingNewCount} menunggu · {verifiedCount} verified
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `Semua (${reports.length})`],
                ["new_pending", `Pending (${pendingNewCount})`],
                ["verified", `Verified (${verifiedCount})`],
                [
                  "archived",
                  `Arsip (${
                    reports.filter((r) => r.status === "Rejected" || r.status === "Expired").length
                  })`,
                ],
              ] as [FilterTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  filter === key
                    ? "bg-[#101D35] text-white"
                    : "border border-slate-200 bg-[#F8FAFD] text-slate-700 hover:bg-[#EEF4FC]"
                }`}
              >
                {label}
              </button>
            ))}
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
                  <option key={key} value={key}>
                    {label}
                  </option>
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

          {reviewFeedback && (
            <div
              className={`rounded-md px-3 py-2 text-xs font-medium ${
                reviewFeedback.type === "ok"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border border-red-200 bg-red-50 text-red-900"
              }`}
            >
              {reviewFeedback.text}
            </div>
          )}

          {reportsError && (
            <ErrorState
              title="Laporan GeoTrust tidak dapat dimuat"
              description={reportsError}
              onRetry={() => void loadReports()}
            />
          )}

          <div className="space-y-2.5">
            {reportsLoading ? (
              <TableSkeleton rows={4} />
            ) : reports.length === 0 && !reportsError ? (
              <EmptyState title="Belum ada laporan kondisi jalan" />
            ) : visibleReports.length === 0 && !reportsError ? (
              <EmptyState
                title="Tidak ada laporan yang cocok"
                description="Coba ubah filter status, kategori, atau rentang waktu yang dipilih."
              />
            ) : (
              visibleReports.map((rep) => {
                const isNew = rep.status === "Pending";
                const isExpanded = selectedId === rep.id;
                const isSessionNew = newReportIds.includes(rep.id);

                return (
                  <div
                    key={rep.id}
                    className={`rounded-lg border p-3.5 text-xs ${
                      isSessionNew
                        ? "border-blue-300 bg-blue-50/50"
                        : isNew
                          ? "border-amber-300 bg-amber-50/30"
                          : "border-slate-200 bg-[#F8FAFD]"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-[#101D35]">{rep.roadName}</p>
                          {isScenarioReport(rep) && <ScenarioDataBadge />}
                          {isSessionNew && (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                              Baru
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                          {rep.reportedBy.name} ({rep.reportedBy.agency}) ·{" "}
                          {ROAD_CATEGORY_LABELS[rep.category] ?? rep.category} ·{" "}
                          {formatReportedAt(rep.reportedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={rep.status} />
                        <button
                          type="button"
                          onClick={() => setSelectedReport(rep)}
                          className="inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                        >
                          <Eye aria-hidden="true" className="h-3 w-3" />
                          Modal
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedId(isExpanded ? null : rep.id)}
                          className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {isExpanded ? "Tutup" : "Tinjau"}
                        </button>
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs text-slate-700">{rep.description}</p>

                    {isExpanded && (
                      <div className="mt-3 space-y-2.5 border-t border-slate-200 pt-2.5">
                        <div className="grid gap-1.5 font-mono text-[11px] text-slate-600 sm:grid-cols-2">
                          <div>
                            Koordinat: {rep.coordinate.lat}, {rep.coordinate.lng}
                          </div>
                          <div>Radius: ~{rep.affectedRadiusM} m</div>
                          <div>Keparahan: {rep.severity}</div>
                          <div className="inline-flex items-center gap-1">
                            <Clock3 aria-hidden="true" className="h-3 w-3" />
                            Berlaku s/d: {formatReportedAt(rep.expiresAt)}
                          </div>
                        </div>

                        {rep.magmaContext && (
                          <div className="rounded border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                            <strong className="text-[#101D35]">Konteks MAGMA:</strong>{" "}
                            {rep.magmaContext.note}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 rounded border border-slate-200 bg-white p-2.5">
                          <input
                            type="text"
                            disabled={!canVerify}
                            value={reviewNotes[rep.id] ?? ""}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                            }
                            placeholder={
                              canVerify
                                ? "Catatan verifikasi Pusdalops..."
                                : "Login Verifikator untuk mengubah status"
                            }
                            className="h-8 min-w-[180px] flex-1 rounded border border-slate-300 px-2.5 text-xs disabled:bg-slate-100"
                          />
                          <button
                            type="button"
                            disabled={!canVerify}
                            onClick={() => void handleVerifyAction(rep.id, "Needs Confirmation")}
                            className="h-8 rounded bg-amber-600 px-2.5 text-[11px] font-semibold text-white hover:bg-amber-500 disabled:opacity-45"
                          >
                            Konfirmasi
                          </button>
                          <button
                            type="button"
                            disabled={!canVerify}
                            onClick={() => void handleVerifyAction(rep.id, "Verified")}
                            className="h-8 rounded bg-emerald-700 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-600 disabled:opacity-45"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={!canVerify}
                            onClick={() => void handleVerifyAction(rep.id, "Rejected")}
                            className="h-8 rounded bg-red-700 px-2.5 text-[11px] font-semibold text-white hover:bg-red-600 disabled:opacity-45"
                          >
                            Tolak
                          </button>
                        </div>

                        {rep.auditTrail.length > 0 && (
                          <div className="text-[11px] text-slate-500">
                            <strong className="text-[#101D35]">Riwayat Audit:</strong>
                            <ul className="mt-1 space-y-0.5">
                              {rep.auditTrail.map((entry, idx) => (
                                <li key={idx}>
                                  <code>{entry.fromStatus}</code> → <strong>{entry.toStatus}</strong>{" "}
                                  oleh {entry.actorName}: &ldquo;{entry.note}&rdquo;
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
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
