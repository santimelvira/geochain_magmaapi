"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { TableSkeleton } from "@/components/shared/Skeletons";
import { STUDY_AREA_PRESETS } from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import type {
  AgencyCode,
  AidDispatchOrder,
  DataAttribution,
  DispatchPriority,
  DispatchStatus,
  HazardCategory,
  SessionUser,
} from "@/types";

interface DispatchListPayload {
  orders: AidDispatchOrder[];
  newlyCreated: number;
  totalCount: number;
}

const AGENCIES: { code: AgencyCode; label: string }[] = [
  { code: "bpbd", label: "BPBD" },
  { code: "dinkes", label: "Dinkes" },
  { code: "dinsos", label: "Dinsos" },
  { code: "pupr", label: "PUPR" },
  { code: "basarnas", label: "Basarnas" },
  { code: "dishub", label: "Dishub" },
];

const STATUS_BADGE: Record<DispatchStatus, string> = {
  Notified: "border-blue-200 bg-[#EEF4FC] text-[#173B75]",
  Acknowledged: "border-amber-300 bg-amber-50 text-amber-900",
  "En Route": "border-orange-300 bg-orange-50 text-orange-900",
  Delivered: "border-emerald-300 bg-emerald-50 text-emerald-900",
  Cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

const PRIORITY_BAR: Record<DispatchPriority, string> = {
  Extreme: "border-l-red-600",
  Severe: "border-l-orange-600",
  Moderate: "border-l-amber-500",
};

const PRIORITY_BADGE: Record<DispatchPriority, string> = {
  Extreme: "border-red-300 bg-red-50 text-red-900",
  Severe: "border-orange-300 bg-orange-50 text-orange-900",
  Moderate: "border-amber-300 bg-amber-50 text-amber-900",
};

function formatWib(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(d) + " WIB"
  );
}

export default function DispatchPage() {
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [orders, setOrders] = useState<AidDispatchOrder[]>([]);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [agencyFilter, setAgencyFilter] = useState<AgencyCode | "all">("all");
  const [statusFilter, setStatusFilter] = useState<DispatchStatus | "all">("all");
  const [showManualForm, setShowManualForm] = useState(false);

  // Manual dispatch form state
  const [affectedArea, setAffectedArea] = useState("");
  const [hazardTitle, setHazardTitle] = useState("");
  const [hazardCategory, setHazardCategory] = useState<HazardCategory>("ground_movement");
  const [agencyCode, setAgencyCode] = useState<AgencyCode>("dinsos");
  const [priority, setPriority] = useState<DispatchPriority>("Severe");
  const [aidPackage, setAidPackage] = useState("");
  const [recommendedAction, setRecommendedAction] = useState("");
  const [lat, setLat] = useState(STUDY_AREA_PRESETS[0].center.lat);
  const [lng, setLng] = useState(STUDY_AREA_PRESETS[0].center.lng);
  const [submitting, setSubmitting] = useState(false);

  const fetchDispatches = useCallback(async (sync = true, signal?: AbortSignal) => {
    const res = await fetchApiEnvelope<DispatchListPayload>(
      `/api/dispatches?sync=${sync ? "true" : "false"}`,
      signal
    );
    return res;
  }, []);

  const applyDispatches = useCallback((res: Awaited<ReturnType<typeof fetchDispatches>>) => {
    setOrders(res.data.orders);
    if (res.attribution) setAttribution(res.attribution);
    if (res.data.newlyCreated > 0) {
      setFeedback({
        type: "ok",
        text: `${res.data.newlyCreated} notifikasi pengerahan bantuan baru otomatis dikirim ke dinas terkait dari feed MAGMA.`,
      });
    }
  }, []);

  const loadDispatches = useCallback(
    async (sync = true) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchDispatches(sync);
        applyDispatches(res);
      } catch (err) {
        setError(getErrorMessage(err, "Gagal memuat data distribusi bantuan dinas."));
      } finally {
        setLoading(false);
      }
    },
    [applyDispatches, fetchDispatches]
  );

  useEffect(() => {
    const controller = new AbortController();
          fetch("/api/auth/login", { cache: "no-store", signal: controller.signal })
            .then((res) => (res.ok ? res.json() : null))
            .then((json: { data?: { user?: SessionUser | null } } | null) => {
              if (controller.signal.aborted) return;
              const user = json?.data?.user ?? null;
              setSessionUser(user);
              setSessionLoading(false);

              if (user?.role !== "verifier") {
                setLoading(false);
                return;
              }

              void fetchDispatches(true, controller.signal)
                .then((res) => {
                  if (!controller.signal.aborted) {
                    applyDispatches(res);
                    setError(null);
                  }
                })
                .catch((err: unknown) => {
                  if (!controller.signal.aborted) {
                    setError(getErrorMessage(err, "Gagal memuat data distribusi bantuan dinas."));
                  }
                })
                .finally(() => {
                  if (!controller.signal.aborted) setLoading(false);
                });
            })
      .catch (() => {
                if (!controller.signal.aborted) {
                  setSessionUser(null);
                  setSessionLoading(false);
                  setLoading(false);
                }
            });
          return () => controller.abort();
        }, [applyDispatches, fetchDispatches]);

    const agencyCounts = useMemo(() => {
      const counts: Record<AgencyCode, number> = {
        bpbd: 0,
        dinkes: 0,
        dinsos: 0,
        pupr: 0,
        basarnas: 0,
        dishub: 0,
      };
      for (const o of orders) {
        if (o.status !== "Delivered" && o.status !== "Cancelled") {
          counts[o.agencyCode] += 1;
        }
      }
      return counts;
    }, [orders]);

    const filteredOrders = useMemo(() => {
      return orders.filter((o) => {
        if (agencyFilter !== "all" && o.agencyCode !== agencyFilter) return false;
        if (statusFilter !== "all" && o.status !== statusFilter) return false;
        return true;
      });
    }, [orders, agencyFilter, statusFilter]);

    async function handleStatusUpdate(orderId: string, toStatus: DispatchStatus, defaultNote: string) {
      setFeedback(null);
      try {
        const res = await fetch(`/api/dispatches/${encodeURIComponent(orderId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toStatus, note: defaultNote }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setFeedback({ type: "err", text: json.error || "Gagal memperbarui status bantuan." });
        } else {
          setFeedback({
            type: "ok",
            text: `Status distribusi ${orderId} diperbarui menjadi ${toStatus}.`,
          });
          await loadDispatches(false);
        }
      } catch {
        setFeedback({ type: "err", text: "Gagal menghubungi server distribusi bantuan." });
      }
    }

    async function handleManualSubmit(e: React.FormEvent) {
      e.preventDefault();
      setSubmitting(true);
      setFeedback(null);
      try {
        const res = await fetch("/api/dispatches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            affectedArea,
            hazardTitle,
            hazardCategory,
            coordinate: { lat: Number(lat), lng: Number(lng) },
            priority,
            agencyCode,
            aidPackage,
            recommendedAction,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setFeedback({ type: "err", text: json.error || "Gagal mengirim instruksi bantuan." });
        } else {
          setFeedback({
            type: "ok",
            text: `Notifikasi pengerahan bantuan terkirim ke ${json.data.agencyName} untuk ${affectedArea}.`,
          });
          setAffectedArea("");
          setHazardTitle("");
          setAidPackage("");
          setRecommendedAction("");
          setShowManualForm(false);
          await loadDispatches(false);
        }
      } catch {
        setFeedback({ type: "err", text: "Kesalahan jaringan saat mengirim instruksi." });
      } finally {
        setSubmitting(false);
      }
    }

    const isVerifier = sessionUser?.role === "verifier";

    if (sessionLoading) {
      return (
        <div className="space-y-3">
          <PageHeader
            eyebrow="Auto-Dispatch · Koordinasi Lintas Dinas"
            title="Distribusi Bantuan & Notifikasi Dinas Terkait"
            description="Memeriksa hak akses Verifikator Pusdalops..."
          />
          <TableSkeleton rows={4} />
        </div>
      );
    }

    if (!isVerifier) {
      return (
        <div className="space-y-4">
          <PageHeader
            eyebrow="Akses Terbatas · RBAC"
            title="Distribusi Bantuan & Notifikasi Dinas"
            description="Halaman ini hanya tersedia untuk peran Verifikator Pusdalops."
            action={
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-[#101D35] hover:bg-slate-50"
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                Kembali ke Dashboard
              </Link>
            }
          />
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-xs text-red-950"
          >
            <ShieldAlert aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
            <div className="space-y-1.5">
              <p className="text-sm font-bold text-red-900">
                Akses Ditolak — Khusus Verifikator Pusdalops
              </p>
              <p className="leading-5">
                Akun dengan peran <strong>Petugas</strong> tidak memiliki izin untuk melihat,
                mengirim, atau memperbarui status distribusi bantuan dinas.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <PageHeader
          eyebrow="Auto-Dispatch · Koordinasi Lintas Dinas"
          title="Distribusi Bantuan & Notifikasi Dinas Terkait"
          description="Deteksi wilayah terdampak dari MAGMA API v2, kirim notifikasi pengerahan bantuan ke dinas terkait, dan arahkan armada lewat GeoRoute."
          action={
            <>
              <button
                type="button"
                onClick={() => setShowManualForm((v) => !v)}
                className="h-9 rounded-md border border-white/25 bg-[#173B75] px-3 text-xs font-semibold text-white hover:bg-[#1E4B94]"
              >
                {showManualForm ? "Tutup Form" : "+ Kirim Manual"}
              </button>
              <button
                type="button"
                onClick={() => void loadDispatches(true)}
                disabled={loading}
                className="h-9 rounded-md bg-white px-3.5 text-xs font-semibold text-[#101D35] hover:bg-blue-50 disabled:opacity-60"
              >
                {loading ? "Menyinkronkan..." : "Sinkronkan MAGMA"}
              </button>
            </>
          }
        />

        <AttributionBanner attribution={attribution} compact />

        {feedback && (
          <div
            role="status"
            className={`rounded-lg px-3.5 py-2 text-xs font-medium ${feedback.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border border-red-200 bg-red-50 text-red-900"
              }`}
          >
            {feedback.text}
          </div>
        )}

        {error && (
          <ErrorState
            title="Gagal memuat data distribusi bantuan"
            description={error}
            onRetry={() => void loadDispatches(true)}
          />
        )}

        {/* Manual Dispatch Form */}
        {showManualForm && (
          <form
            onSubmit={handleManualSubmit}
            className="space-y-3 rounded-xl border border-blue-200 bg-white p-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-sm font-bold text-[#101D35]">
                Kirim Notifikasi Bantuan Manual ke Dinas
              </h2>
              <div className="flex flex-wrap gap-1">
                {STUDY_AREA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setLat(p.center.lat);
                      setLng(p.center.lng);
                      if (!affectedArea) setAffectedArea(p.name);
                    }}
                    className="rounded border border-slate-200 bg-[#F8FAFD] px-2 py-0.5 text-[10px] font-medium text-slate-700 hover:bg-[#EEF4FC]"
                  >
                    {p.name.split(" ")[1]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Desa / Kecamatan Terdampak
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={affectedArea}
                  onChange={(e) => setAffectedArea(e.target.value)}
                  placeholder="Contoh: Desa Glagaharjo, Cangkringan"
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Kejadian Bencana
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={hazardTitle}
                  onChange={(e) => setHazardTitle(e.target.value)}
                  placeholder="Contoh: Erupsi & Hujan Abu G. Merapi"
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700">Dinas Tujuan</label>
                <select
                  value={agencyCode}
                  onChange={(e) => setAgencyCode(e.target.value as AgencyCode)}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs"
                >
                  <option value="bpbd">BPBD &amp; Pusdalops</option>
                  <option value="dinkes">Dinas Kesehatan &amp; Ambulans</option>
                  <option value="dinsos">Dinas Sosial &amp; Logistik</option>
                  <option value="pupr">Dinas PUPR &amp; Alat Berat</option>
                  <option value="basarnas">Basarnas &amp; Tim SAR</option>
                  <option value="dishub">Dinas Perhubungan</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">Bahaya</label>
                  <select
                    value={hazardCategory}
                    onChange={(e) => setHazardCategory(e.target.value as HazardCategory)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="volcano">Gunung Api</option>
                    <option value="eruption">Letusan</option>
                    <option value="earthquake">Gempa</option>
                    <option value="tsunami">Tsunami</option>
                    <option value="ground_movement">Longsor</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700">Prioritas</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as DispatchPriority)}
                    className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
                  >
                    <option value="Extreme">Extreme</option>
                    <option value="Severe">Severe</option>
                    <option value="Moderate">Moderate</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Paket Bantuan yang Dibutuhkan
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={aidPackage}
                  onChange={(e) => setAidPackage(e.target.value)}
                  placeholder="Contoh: 500 masker N95, air bersih, paket sembako"
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[240px] flex-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Instruksi Pengerahan
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={recommendedAction}
                  onChange={(e) => setRecommendedAction(e.target.value)}
                  placeholder="Contoh: Kirim armada logistik menuju Balai Desa via jalur selatan aman"
                  className="mt-1 h-9 w-full rounded-md border border-slate-300 px-2.5 text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-9 rounded-md bg-[#2563EB] px-5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {submitting ? "Mengirim..." : "Kirim Notifikasi Dinas"}
              </button>
            </div>
          </form>
        )}

        {/* Agency Summary Strip */}
        <section aria-label="Notifikasi aktif per dinas" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {AGENCIES.map(({ code, label }) => {
            const active = agencyFilter === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setAgencyFilter(active ? "all" : code)}
                className={`rounded-lg border px-3 py-2 text-left transition ${active
                    ? "border-[#2563EB] bg-[#101D35] text-white"
                    : "border-slate-200 bg-white text-[#101D35] hover:border-blue-300"
                  }`}
              >
                <p
                  className={`font-mono text-[10px] font-semibold uppercase ${active ? "text-blue-200" : "text-slate-500"
                    }`}
                >
                  {label}
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
                  {agencyCounts[code]}
                </p>
              </button>
            );
          })}
        </section>

        {/* Status Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["all", `Semua (${orders.length})`],
                ["Notified", `Terkirim (${orders.filter((o) => o.status === "Notified").length})`],
                [
                  "Acknowledged",
                  `Dikonfirmasi (${orders.filter((o) => o.status === "Acknowledged").length})`,
                ],
                ["En Route", `Berangkat (${orders.filter((o) => o.status === "En Route").length})`],
                ["Delivered", `Tiba (${orders.filter((o) => o.status === "Delivered").length})`],
              ] as [DispatchStatus | "all", string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${statusFilter === key
                    ? "bg-[#101D35] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-[#EEF4FC]"
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          {agencyFilter !== "all" && (
            <button
              type="button"
              onClick={() => setAgencyFilter("all")}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Tampilkan semua dinas
            </button>
          )}
        </div>

        {/* Dispatch List */}
        {loading ? (
          <TableSkeleton rows={4} />
        ) : filteredOrders.length === 0 ? (
          <EmptyState
            title="Belum ada notifikasi distribusi pada filter ini"
            description="Klik Sinkronkan MAGMA untuk menarik kejadian terbaru atau buat instruksi manual."
          />
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredOrders.map((order) => (
              <article
                key={order.id}
                className={`flex flex-col justify-between rounded-xl border border-slate-200 border-l-4 ${PRIORITY_BAR[order.priority]} bg-white p-4`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#101D35] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          {order.agencyName}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${PRIORITY_BADGE[order.priority]}`}
                        >
                          {order.priority}
                        </span>
                        {order.autoGenerated && (
                          <span className="font-mono text-[10px] text-slate-500">Auto-MAGMA</span>
                        )}
                      </div>
                      <h2 className="mt-2 text-sm font-bold text-[#101D35]">{order.affectedArea}</h2>
                      <p className="text-xs text-slate-600">
                        {order.hazardTitle} · <strong className="font-semibold">{order.hazardOfficialStatus}</strong>
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[order.status]}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-[#F8FAFD] px-3 py-2 text-xs">
                    <p className="font-semibold text-[#101D35]">Paket Bantuan: {order.aidPackage}</p>
                    <p className="mt-0.5 text-[11px] text-slate-600">{order.recommendedAction}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {order.status === "Notified" && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleStatusUpdate(
                            order.id,
                            "Acknowledged",
                            `Dikonfirmasi oleh ${order.agencyName}.`
                          )
                        }
                        className="h-7 rounded bg-[#2563EB] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Konfirmasi Dinas
                      </button>
                    )}
                    {(order.status === "Notified" || order.status === "Acknowledged") && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleStatusUpdate(
                            order.id,
                            "En Route",
                            `Armada ${order.agencyName} berangkat menuju ${order.affectedArea}.`
                          )
                        }
                        className="h-7 rounded bg-orange-600 px-2.5 text-[11px] font-semibold text-white hover:bg-orange-500"
                      >
                        Armada Berangkat
                      </button>
                    )}
                    {order.status === "En Route" && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleStatusUpdate(
                            order.id,
                            "Delivered",
                            `Bantuan ${order.agencyName} tiba di ${order.affectedArea}.`
                          )
                        }
                        className="h-7 rounded bg-emerald-700 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-600"
                      >
                        Tandai Tiba
                      </button>
                    )}

                    <Link
                      href={`/georoute?destLat=${order.coordinate.lat}&destLng=${order.coordinate.lng}`}
                      className="inline-flex h-7 items-center rounded border border-slate-300 bg-white px-2.5 text-[11px] font-semibold text-[#101D35] hover:bg-[#EEF4FC]"
                    >
                      Rute Bantuan ↗
                    </Link>
                  </div>

                  <span className="font-mono text-[10px] text-slate-500">
                    {formatWib(order.notifiedAt)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }
