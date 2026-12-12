"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, HelpCircle, Lock, ShieldCheck, XCircle } from "lucide-react";
import { ROAD_CATEGORY_LABELS } from "@/constants/attribution";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { ScenarioDataBadge } from "@/components/shared/ScenarioDataBadge";
import { Skeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { isScenarioReport } from "@/utils/reportData";
import type { RoadConditionReport, SessionUser, VerificationStatus } from "@/types";

type FilterKey = "all" | "pending" | "verified" | "closed_archive";

export default function VerificationPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const fetchReports = useCallback(async () => {
    const repRes = await fetch("/api/reports", { cache: "no-store" });
    const repJson = await repRes.json();
    if (!repRes.ok || !repJson.success) {
      throw new Error(repJson.error || "Gagal memuat laporan verifikasi.");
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
      setReportsError(error instanceof Error ? error.message : "Gagal memuat data verifikasi.");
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
          setReportsError(error instanceof Error ? error.message : "Gagal memuat data verifikasi.");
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

  async function handleAction(reportId: string, toStatus: VerificationStatus) {
    setFeedback(null);
    const note = (notes[reportId] || "").trim() || `Status diperbarui menjadi ${toStatus}.`;
    const res = await fetch("/api/verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, toStatus, note }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setFeedback({ type: "err", text: json.error || "Gagal memperbarui verifikasi." });
    } else {
      setFeedback({
        type: "ok",
        text: `Status laporan ${reportId} berhasil diperbarui menjadi "${toStatus}".`,
      });
      setNotes((prev) => ({ ...prev, [reportId]: "" }));
      await loadReports();
    }
  }

  const filteredReports = reports.filter((r) => {
    if (filter === "pending")
      return r.status === "Pending" || r.status === "Needs Confirmation";
    if (filter === "verified") return r.status === "Verified";
    if (filter === "closed_archive")
      return r.status === "Rejected" || r.status === "Expired";
    return true;
  });

  const canVerify = user?.role === "verifier";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Verifikasi GeoTrust"
        title="Panel Verifikasi Kondisi Jalan (Pusdalops)"
        description={
          <>
          Tinjau laporan petugas lapangan. Hanya penutupan berstatus <strong>Verified</strong> yang
          akan ditandai sebagai jalur rusak terkonfirmasi dan dialihkan otomatis pada{" "}
          <strong>GeoRoute</strong>.
          </>
        }
      />

      {sessionLoading ? (
        <div role="status" aria-label="Memeriksa akses verifikator" aria-busy="true" className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <span className="sr-only">Memeriksa akses verifikator</span>
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : sessionError ? (
        <ErrorState
          title="Status sesi tidak dapat diperiksa"
          description={sessionError}
          onRetry={() => {
            setSessionLoading(true);
            setSessionError(null);
            void loadSession();
          }}
        />
      ) : canVerify ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          Akses Verifikator Aktif: <strong>{user.name}</strong> ({user.agency})
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              {user
                ? `Anda masuk sebagai Petugas (${user.email}). Pengubahan status verifikasi memerlukan akun Verifikator Pusdalops.`
                : "Masuk sebagai Verifikator Pusdalops untuk menyetujui atau menolak laporan kondisi jalan."}
            </span>
          </div>
          <Link
            href="/login?next=/verification"
            className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-semibold text-white hover:bg-slate-800"
          >
            Login Verifikator →
          </Link>
        </div>
      )}

      {/* Filter Tabs */}
      {reportsLoading ? (
        <div role="status" aria-label="Memuat filter laporan" aria-busy="true" className="flex flex-wrap gap-1.5">
          <span className="sr-only">Memuat jumlah laporan</span>
          {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-9 w-36 rounded-xl" />)}
        </div>
      ) : (
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["all", `Semua (${reports.length})`],
            [
              "pending",
              `Menunggu Tinjauan (${
                reports.filter(
                  (r) => r.status === "Pending" || r.status === "Needs Confirmation"
                ).length
              })`,
            ],
            [
              "verified",
              `Verified / Aktif di GeoRoute (${
                reports.filter((r) => r.status === "Verified").length
              })`,
            ],
            [
              "closed_archive",
              `Ditolak / Kedaluwarsa (${
                reports.filter((r) => r.status === "Rejected" || r.status === "Expired").length
              })`,
            ],
          ] as [FilterKey, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === key
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      )}

      {feedback && (
        <div
          className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
            feedback.type === "ok"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="space-y-3.5">
        {reportsError && (
          <ErrorState
            title="Laporan verifikasi tidak dapat dimuat"
            description={reportsError}
            onRetry={() => {
              setReportsLoading(true);
              setReportsError(null);
              void loadReports();
            }}
          />
        )}
        {reportsLoading ? (
          <TableSkeleton rows={4} />
        ) : filteredReports.length === 0 ? (
          reportsError ? null : (
            <EmptyState title="Tidak ada laporan pada kategori ini." />
          )
        ) : (
          filteredReports.map((rep) => (
            <div
              key={rep.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">{rep.roadName}</h2>
                    {isScenarioReport(rep) && <ScenarioDataBadge />}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {ROAD_CATEGORY_LABELS[rep.category] ?? rep.category} · Radius ~
                    {rep.affectedRadiusM} m · Pelapor: {rep.reportedBy.name} (
                    {rep.reportedBy.agency})
                  </p>
                </div>
                <span
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                    rep.status === "Verified"
                      ? "border-red-200 bg-red-100 text-red-800"
                      : rep.status === "Pending" || rep.status === "Needs Confirmation"
                        ? "border-amber-200 bg-amber-100 text-amber-900"
                        : "border-slate-300 bg-slate-100 text-slate-700"
                  }`}
                >
                  {rep.status === "Verified" ? "✕ Verified (Jalur Rusak Aktif)" : rep.status}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{rep.description}</p>

              {rep.magmaContext && (
                <p className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <strong>Korelasi Spasial MAGMA:</strong> {rep.magmaContext.note}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  disabled={!canVerify}
                  value={notes[rep.id] ?? ""}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))}
                  placeholder="Catatan keputusan verifikasi (tersimpan di audit trail)..."
                  className="min-w-[230px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs disabled:bg-slate-100"
                />
                <button
                  type="button"
                  disabled={!canVerify}
                  onClick={() => handleAction(rep.id, "Verified")}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-45"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verify Hambatan
                </button>
                <button
                  type="button"
                  disabled={!canVerify}
                  onClick={() => handleAction(rep.id, "Needs Confirmation")}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-45"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Minta Konfirmasi
                </button>
                <button
                  type="button"
                  disabled={!canVerify}
                  onClick={() => handleAction(rep.id, "Rejected")}
                  className="inline-flex items-center gap-1 rounded-xl bg-red-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-45"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Tolak
                </button>
              </div>

              {rep.auditTrail.length > 0 && (
                <div className="mt-3.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <strong>Audit Trail Verifikasi:</strong>
                  <ul className="mt-1 space-y-0.5">
                    {rep.auditTrail.map((entry, idx) => (
                      <li key={idx}>
                        <code>{entry.fromStatus}</code> → <strong>{entry.toStatus}</strong> oleh{" "}
                        {entry.actorName} — <em>&ldquo;{entry.note}&rdquo;</em>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )))}
      </div>
    </div>
  );
}
