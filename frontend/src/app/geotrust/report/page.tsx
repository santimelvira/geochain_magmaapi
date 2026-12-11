"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  HelpCircle,
  Lock,
  MapPin,
  RotateCcw,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { MapSkeleton, Skeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ROAD_CATEGORY_LABELS, STUDY_AREA_PRESETS } from "@/constants/attribution";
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
  loading: () => <MapSkeleton className="h-[220px]" label="Memuat pemilih titik peta" />,
});

type FilterTab = "all" | "new_pending" | "verified" | "archived";

function formatReportTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(d) + " WIB"
  );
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  async function loadReports() {
    if (reports.length === 0) setReportsLoading(true);
    setReportsError(null);
    try {
      const repRes = await fetch("/api/reports", { cache: "no-store" });
      const repJson = await repRes.json();
      if (!repRes.ok || !repJson.success) {
        throw new Error(repJson.error || "Gagal memuat laporan kondisi jalan.");
      }
      setReports(Array.isArray(repJson.data) ? repJson.data : []);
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
      const response = await fetch("/api/auth/login", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Gagal memeriksa sesi petugas.");
      setUser(json.data?.user ?? null);
    } catch (error) {
      setSessionError(
        error instanceof Error ? error.message : "Gagal memeriksa sesi petugas."
      );
    } finally {
      setSessionLoading(false);
    }
  }

  useEffect(() => {
    void Promise.all([loadReports(), loadSession()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
        setMessage({
          type: "ok",
          text: `Laporan baru tersimpan (${json.data.status}) dan belum dianggap penutupan resmi sampai diverifikasi.`,
        });
        setRoadName("");
        setDescription("");
        setSelectedId(json.data.id);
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
          text: `Status laporan ${reportId} berhasil diperbarui menjadi "${toStatus}".`,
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

  const filteredReports = reports.filter((r) => {
    if (filter === "new_pending")
      return r.status === "Pending" || r.status === "Needs Confirmation";
    if (filter === "verified") return r.status === "Verified";
    if (filter === "archived") return r.status === "Rejected" || r.status === "Expired";
    return true;
  });

  const canVerify = user?.role === "verifier";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Emergency Operations · GeoTrust"
        title="GeoTrust Reports & Pemeriksaan Akses Jalan"
        description="Pusat pencatatan dan verifikasi kondisi jalan dari petugas lapangan. Hanya laporan berstatus Verified yang menjadi dasar penghindaran rute otomatis pada GeoRoute."
      />

      {sessionLoading ? (
        <div
          role="status"
          aria-label="Memeriksa sesi petugas"
          aria-busy="true"
          className="rounded-xl border border-slate-200 bg-white px-4 py-3"
        >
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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
          <span className="inline-flex items-center gap-2 font-medium">
            <ShieldCheck className="h-4 w-4 text-emerald-700" />
            Sesi aktif: <strong>{user.name}</strong> ({user.agency}) · Peran:{" "}
            <strong className="uppercase">
              {canVerify ? "Verifikator Pusdalops (Dapat Memverifikasi)" : "Petugas Lapangan"}
            </strong>
          </span>
          {!canVerify && (
            <Link href="/login?next=/geotrust" className="font-semibold text-emerald-800 underline">
              Ganti ke Akun Verifikator →
            </Link>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Masuk sebagai <strong>Petugas</strong> untuk mengirim laporan baru, atau sebagai{" "}
              <strong>Verifikator Pusdalops</strong> untuk memverifikasi status penutupan jalan.
            </span>
          </div>
          <Link
            href="/login?next=/geotrust"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Login Petugas / Verifikator →
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Formulir Laporan Kondisi Jalan</h2>
            <div className="flex flex-wrap gap-1">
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
              Titik Lokasi pada Peta (Klik Peta)
            </label>
            <div className="mt-1.5">
              <GeoChainMap
                center={{ lat, lng }}
                zoom={12}
                reports={reports}
                selectedOrigin={{ lat, lng }}
                onMapClick={handlePickCoord}
                heightClass="h-[220px]"
                showRouteLegend={false}
              />
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <MapPin className="h-3 w-3" /> Koordinat: <code>{lat}</code>, <code>{lng}</code>
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Nama Jalan atau Lokasi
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
              <label className="block text-xs font-semibold text-slate-700">
                Kategori Kondisi Jalan
              </label>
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
                Tingkat Keparahan
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as RoadReportSeverity)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="low">Rendah</option>
                <option value="medium">Sedang (Akses Terbatas)</option>
                <option value="high">Tinggi (Rusak / Sulit Dilalui)</option>
                <option value="critical">Kritis (Tertutup Total)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Radius Hambatan (meter)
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
                Masa Berlaku (jam)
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
              Deskripsi Kondisi Jalan
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kondisi jalan, hambatan akses armada evakuasi/logistik, dan patokan lapangan..."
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

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting || !user}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {submitting ? "Mengirim..." : "Submit Report"}
            </button>
            <button
              type="button"
              onClick={handleResetForm}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </form>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Daftar Laporan &amp; Pemeriksaan Status ({reports.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                {pendingNewCount} laporan baru/menunggu pemeriksaan · {verifiedCount} penutupan
                terverifikasi aktif
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `Semua (${reports.length})`],
                ["new_pending", `NEW / Perlu Diperiksa (${pendingNewCount})`],
                ["verified", `Verified (${verifiedCount})`],
                [
                  "archived",
                  `Rejected / Expired (${
                    reports.filter((r) => r.status === "Rejected" || r.status === "Expired").length
                  })`,
                ],
              ] as [FilterTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  filter === key
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {reviewFeedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs font-medium ${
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

          <div className="space-y-3">
            {reportsLoading ? (
              <TableSkeleton rows={4} />
            ) : filteredReports.length === 0 ? (
              reportsError ? null : (
                <EmptyState
                  title="Belum ada laporan pada kategori ini"
                  description="Laporan baru yang dikirim oleh petugas lapangan akan muncul di sini."
                />
              )
            ) : (
              filteredReports.map((rep) => {
                const isNew = rep.status === "Pending";
                const isExpanded = selectedId === rep.id;

                return (
                  <div
                    key={rep.id}
                    className={`rounded-xl border p-4 text-xs transition ${
                      isNew
                        ? "border-amber-300 bg-amber-50/40"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {isNew && (
                            <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
                              NEW
                            </span>
                          )}
                          <span className="font-bold text-slate-900">{rep.roadName}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {rep.reportedBy.name} ({rep.reportedBy.agency}) ·{" "}
                          {ROAD_CATEGORY_LABELS[rep.category] ?? rep.category} ·{" "}
                          {formatReportTime(rep.reportedAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={rep.status}
                          label={rep.status === "Verified" ? "✕ Verified" : rep.status}
                        />
                        <button
                          type="button"
                          onClick={() => setSelectedId(isExpanded ? null : rep.id)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {isExpanded ? "Tutup" : "Detail & Periksa"}
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 leading-relaxed text-slate-700">{rep.description}</p>

                    {isExpanded && (
                      <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
                        <div className="grid gap-2 text-[11px] text-slate-600 sm:grid-cols-2">
                          <div>
                            <strong>Koordinat:</strong> {rep.coordinate.lat}, {rep.coordinate.lng}
                          </div>
                          <div>
                            <strong>Radius Hambatan:</strong> ~{rep.affectedRadiusM} meter
                          </div>
                          <div>
                            <strong>Tingkat Keparahan:</strong> {rep.severity}
                          </div>
                          <div>
                            <strong>Berlaku Sampai:</strong> {formatReportTime(rep.expiresAt)}
                          </div>
                        </div>

                        {rep.magmaContext && (
                          <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
                            <strong>Konteks Spasial MAGMA:</strong> {rep.magmaContext.note}
                          </div>
                        )}

                        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                          <div className="font-bold text-slate-800">
                            Pemeriksaan &amp; Pembaruan Status Laporan
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              disabled={!canVerify}
                              value={reviewNotes[rep.id] ?? ""}
                              onChange={(e) =>
                                setReviewNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                              }
                              placeholder={
                                canVerify
                                  ? "Catatan pemeriksaan Pusdalops..."
                                  : "Login sebagai Verifikator untuk mengubah status"
                              }
                              className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs disabled:bg-slate-100"
                            />
                            <button
                              type="button"
                              disabled={!canVerify}
                              onClick={() => void handleVerifyAction(rep.id, "Needs Confirmation")}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-500 disabled:opacity-45"
                            >
                              <HelpCircle className="h-3.5 w-3.5" />
                              Reviewed
                            </button>
                            <button
                              type="button"
                              disabled={!canVerify}
                              onClick={() => void handleVerifyAction(rep.id, "Verified")}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-600 disabled:opacity-45"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={!canVerify}
                              onClick={() => void handleVerifyAction(rep.id, "Rejected")}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-red-600 disabled:opacity-45"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>

                        {rep.auditTrail.length > 0 && (
                          <div className="text-[11px] text-slate-500">
                            <strong>Riwayat Pemeriksaan:</strong>
                            <ul className="mt-1 space-y-0.5">
                              {rep.auditTrail.map((entry, idx) => (
                                <li key={idx}>
                                  <code>{entry.fromStatus}</code> → <strong>{entry.toStatus}</strong>{" "}
                                  oleh {entry.actorName} — <em>&ldquo;{entry.note}&rdquo;</em>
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
        </div>
      </div>
    </div>
  );
}
