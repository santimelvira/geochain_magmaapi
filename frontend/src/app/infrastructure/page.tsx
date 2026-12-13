"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Building2, Clock3, Database, Navigation, Search } from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { ErrorState } from "@/components/shared/DataState";
import { CardSkeleton, MapSkeleton } from "@/components/shared/Skeletons";
import { PageHeader } from "@/components/shared/PageHeader";
import { STUDY_AREA_PRESETS } from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import type {
  DataAttribution,
  FacilityCategory,
  OsmFacilitiesPayload,
  PublicFacility,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => (
    <MapSkeleton className="h-[380px]" label="Memuat peta infrastruktur publik" />
  ),
});

const CATEGORY_LABELS: Record<FacilityCategory, string> = {
  hospital: "Rumah Sakit",
  clinic: "Puskesmas / Klinik",
  fire_station: "Pos Pemadam Kebakaran",
  shelter: "Posko / Barak Pengungsian",
  school: "Sekolah / Pendidikan",
  police: "Pos Kepolisian",
  logistics_hub: "Gudang Logistik",
};

function formatFetchedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu pengambilan tidak tersedia";
  return `${new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date)} WIB`;
}

export default function InfrastructurePage() {
  const [studyAreaId, setStudyAreaId] = useState(STUDY_AREA_PRESETS[0].id);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const preset =
    STUDY_AREA_PRESETS.find((p) => p.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];

  useEffect(() => {
    const controller = new AbortController();
    fetchApiEnvelope<OsmFacilitiesPayload>(
      `/api/osm?studyAreaId=${encodeURIComponent(studyAreaId)}`,
      controller.signal
    )
      .then((response) => {
        setOsm(response.data);
        setAttribution(response.attribution ?? null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(getErrorMessage(error, "Gagal memuat data fasilitas."));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [studyAreaId, reloadKey]);

  const filtered: PublicFacility[] = (osm?.facilities ?? []).filter((f) => {
    if (categoryFilter !== "all" && f.category !== categoryFilter) return false;
    if (search.trim() && !f.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Akses Layanan Darurat"
        title="Infrastruktur &amp; Fasilitas Layanan Darurat"
        description={
          <>
            Daftar rumah sakit, puskesmas, pos pemadam kebakaran, dan posko pada area studi dari
            OpenStreetMap, siap dipilih sebagai tujuan di <strong>GeoRoute</strong>.
          </>
        }
        action={
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-slate-600">
            Area studi
            <select
              value={studyAreaId}
              onChange={(e) => {
                setLoading(true);
                setLoadError(null);
                setOsm(null);
                setAttribution(null);
                setStudyAreaId(e.target.value);
              }}
              className="min-w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              {STUDY_AREA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {osm && (
        <section
          role="status"
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
            osm.isFallback
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : "border-emerald-200 bg-emerald-50/70 text-emerald-950"
          }`}
        >
          {osm.isFallback ? (
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          ) : (
            <Database aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold">
              {osm.isFallback
                ? "Fallback lokal — bukan data OpenStreetMap live"
                : "Data fasilitas dari OpenStreetMap (Overpass)"}
            </p>
            <p className="mt-1 break-words text-[11px] leading-5">
              Sumber: <strong>{osm.source}</strong> · Total <strong>{osm.facilities.length}</strong>{" "}
              titik terdata
              {osm.isFallback
                ? " (data cadangan lokal karena Overpass API sedang tidak terjangkau — bukan data live terverifikasi)."
                : " (data langsung OpenStreetMap, sudah dideduplikasi spasial)."}
            </p>
            <p className="inline-flex flex-wrap items-center gap-1 text-[11px] leading-5">
              <Clock3 aria-hidden="true" className="h-3 w-3" />
              Diambil: {formatFetchedAt(osm.fetchedAt)}
            </p>
          </div>
        </section>
      )}

      <GeoChainMap
        center={preset.center}
        zoom={preset.zoom}
        facilities={filtered}
        heightClass="h-[380px]"
        showRouteLegend={false}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            ["all", "Semua Fasilitas"],
            ["hospital", "Rumah Sakit"],
            ["clinic", "Puskesmas / Klinik"],
            ["fire_station", "Pemadam Kebakaran"],
            ["police", "Pos Kepolisian"],
            ["shelter", "Posko / Pengungsian"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategoryFilter(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                categoryFilter === key
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama fasilitas..."
            className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={6} />
      ) : loadError ? (
        <ErrorState
          title="Data fasilitas tidak tersedia"
          description={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setOsm(null);
            setAttribution(null);
            setReloadKey((key) => key + 1);
          }}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Tidak ada fasilitas yang cocok dengan filter pencarian pada area studi ini.
        </div>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((fac) => (
            <div
              key={fac.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 shrink-0 text-blue-600" />
                    <h2 className="text-xs font-bold text-slate-900">{fac.name}</h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      fac.exposureLevel === "high_proximity"
                        ? "bg-red-100 text-red-800"
                        : fac.exposureLevel === "watch"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-100 text-emerald-800"
                    }`}
                  >
                    {fac.exposureLevel === "high_proximity"
                      ? "Proksimitas Dekat"
                      : fac.exposureLevel === "watch"
                        ? "Zona Pantau"
                        : "Di Luar Proksimitas Inti"}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] text-slate-600">
                  {CATEGORY_LABELS[fac.category] ?? fac.category}
                  {fac.nearestHazardKm !== null && fac.nearestHazardKm !== undefined
                    ? ` · ~${fac.nearestHazardKm} km dari ${fac.nearestHazardTitle ?? "bahaya"}`
                    : ""}
                </p>
                <p className="mt-1 font-mono text-[10px] text-slate-400">
                  {fac.coordinate.lat}, {fac.coordinate.lng} · {fac.source}
                </p>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-100">
                <Link
                  href={`/georoute?preset=${encodeURIComponent(studyAreaId)}&destLat=${fac.coordinate.lat}&destLng=${fac.coordinate.lng}`}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                >
                  <Navigation className="h-3 w-3" />
                  Jadikan Tujuan di GeoRoute
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
