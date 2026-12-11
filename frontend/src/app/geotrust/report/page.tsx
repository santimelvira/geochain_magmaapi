"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Lock, MapPin, Send } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { MapSkeleton, Skeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { ROAD_CATEGORY_LABELS, STUDY_AREA_PRESETS } from "@/constants/attribution";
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

function statusBadgeClass(status: RoadConditionReport["status"]) {
  if (status === "Verified") return "bg-red-100 text-red-800 border-red-200";
  if (status === "Pending" || status === "Needs Confirmation")
    return "bg-amber-100 text-amber-900 border-amber-200";
  return "bg-slate-200 text-slate-700 border-slate-300";
}

function parseCoordinateInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "-" || trimmed === "+" || trimmed === "." || trimmed === "-.") {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function GeoTrustReportPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [roadName, setRoadName] = useState("");
  const [category, setCategory] = useState<RoadReportCategory>("road_closed");
  const [severity, setSeverity] = useState<RoadReportSeverity>("high");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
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

  async function loadReports() {
    if (reports.length === 0) setReportsLoading(true);
    setReportsError(null);
    try {
      const repRes = await fetch("/api/reports", { cache: "no-store" });
      const repJson = await repRes.json();
      if (!repRes.ok || !repJson.success) {
        throw new Error(repJson.error || "Gagal memuat laporan kondisi jalan.");
      }
      setReports(repJson.data);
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
      const response = await fetch("/api/auth/login", { cache: "no-store" });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Gagal memeriksa sesi petugas.");
      setUser(json.data?.user ?? null);
    } catch (error) {
      setSessionError(error instanceof Error ? error.message : "Gagal memeriksa sesi petugas.");
    } finally {
      setSessionLoading(false);
    }
  }

  async function loadData() {
    await Promise.all([loadReports(), loadSession()]);
  }

  useEffect(() => {
    loadData();
  }, []);

  function handlePickCoord(coord: Coordinate) {
    setLat(String(coord.lat));
    setLng(String(coord.lng));
  }

  const parsedLat = parseCoordinateInput(lat);
  const parsedLng = parseCoordinateInput(lng);
  const selectedCoord: Coordinate | null =
    parsedLat !== null && parsedLng !== null ? { lat: parsedLat, lng: parsedLng } : null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);

    if (parsedLat === null || parsedLng === null) {
      setMessage({
        type: "err",
        text: "Pilih titik lokasi di peta atau isi koordinat latitude dan longitude yang valid sebelum mengirim laporan.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadName,
          category,
          severity,
          coordinate: { lat: parsedLat, lng: parsedLng },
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
          text: `Laporan berhasil disimpan dengan status "${json.data.status}" dan masuk ke antrean Verifikasi Pusdalops.`,
        });
        setRoadName("");
        setDescription("");
        setLat("");
        setLng("");
        await loadReports();
      }
    } catch {
      setMessage({ type: "err", text: "Kesalahan jaringan saat mengirim laporan." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          GeoTrust — Pelaporan Hambatan &amp; Kerusakan Jalan
        </h1>
        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
          Khusus petugas lapangan BPBD/SAR/Dinas. Klik titik pada peta untuk menandai lokasi jalan
          rusak atau tertutup; laporan baru berstatus <strong>Pending</strong> sebelum diverifikasi
          Pusdalops.
        </p>
      </div>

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
                    setLat(String(p.center.lat));
                    setLng(String(p.center.lng));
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
                center={selectedCoord ?? STUDY_AREA_PRESETS[0].center}
                zoom={12}
                reports={reports}
                selectedOrigin={selectedCoord}
                onMapClick={handlePickCoord}
                heightClass="h-[230px]"
                showRouteLegend={false}
              />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="Latitude (contoh: -7.6592)"
                aria-label="Latitude Lokasi"
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                inputMode="decimal"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="Longitude (contoh: 110.3725)"
                aria-label="Longitude Lokasi"
                className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
              <MapPin className="h-3 w-3" />{" "}
              {selectedCoord ? (
                <>
                  Koordinat terpilih: <code>{selectedCoord.lat}</code>,{" "}
                  <code>{selectedCoord.lng}</code>
                </>
              ) : (
                "Belum ada lokasi terpilih. Klik peta atau isi koordinat terlebih dahulu."
              )}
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

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Daftar Laporan Kondisi Jalan ({reports.length})
            </h2>
            <span className="text-[11px] text-slate-500">
              Merah = Verified · Kuning = Pending
            </span>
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
            ) : reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{rep.roadName}</span>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {ROAD_CATEGORY_LABELS[rep.category] ?? rep.category} · Radius ~
                      {rep.affectedRadiusM} m
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-bold ${statusBadgeClass(
                      rep.status
                    )}`}
                  >
                    {rep.status === "Verified" ? "✕ Verified (Rusak/Tutup)" : rep.status}
                  </span>
                </div>

                <p className="mt-2 leading-relaxed text-slate-700">{rep.description}</p>

                {rep.magmaContext && (
                  <p className="mt-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-600">
                    <strong>Konteks MAGMA:</strong> {rep.magmaContext.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
