"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { CardSkeleton, MapSkeleton } from "@/components/shared/Skeletons";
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
    <MapSkeleton className="h-[320px]" label="Memuat peta infrastruktur publik" />
  ),
});

const CATEGORY_LABELS: Record<FacilityCategory, string> = {
  hospital: "Rumah Sakit",
  clinic: "Puskesmas / Klinik",
  fire_station: "Pos Pemadam",
  sar_post: "Pos SAR / BPBD",
  shelter: "Posko / Shelter",
  school: "Sekolah",
  police: "Pos Kepolisian",
  logistics_hub: "Gudang Logistik",
};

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
    setLoading(true);
    setLoadError(null);
    setOsm(null);
    setAttribution(null);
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
    <div className="space-y-3">
      <PageHeader
        eyebrow="OpenStreetMap · Validasi Sumber Fasilitas"
        title="Infrastruktur & Fasilitas Layanan Darurat"
        description="RS, puskesmas, pemadam, Pos SAR/BPBD, dan shelter terdeduplikasi dengan label sumber data yang transparan."
        action={
          <select
            aria-label="Pilih area studi"
            value={studyAreaId}
            onChange={(e) => setStudyAreaId(e.target.value)}
            className="h-9 rounded-md border border-white/20 bg-[#173B75] px-3 text-xs font-semibold text-white focus:border-blue-300 focus:outline-none"
          >
            {STUDY_AREA_PRESETS.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#101D35] text-white">
                {p.name}
              </option>
            ))}
          </select>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {osm && (
        <div
          role="status"
          className={`rounded-lg border px-3.5 py-2 text-xs font-medium ${
            osm.isFallback
              ? "border-amber-300 bg-amber-50 text-amber-950"
              : "border-blue-200 bg-[#EEF4FC] text-[#101D35]"
          }`}
        >
          {osm.isFallback ? (
            <span>
              <strong>PERINGATAN SUMBER FALLBACK:</strong> Layanan Overpass OpenStreetMap sedang
              tidak merespons. Data di bawah adalah <strong>data sampel fallback area studi</strong>{" "}
              (belum diverifikasi lapangan), bukan feed OSM langsung.
            </span>
          ) : (
            <span>
              <strong>Sumber Aktif:</strong> {osm.source} ({osm.facilities.length} fasilitas unik
              setelah deduplikasi). Koordinat mengikuti data komunitas OpenStreetMap.
            </span>
          )}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <GeoChainMap
          center={preset.center}
          zoom={preset.zoom}
          facilities={filtered}
          heightClass="h-[320px]"
          showRouteLegend={false}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            ["all", "Semua"],
            ["hospital", "Rumah Sakit"],
            ["clinic", "Puskesmas / Klinik"],
            ["fire_station", "Pemadam"],
            ["sar_post", "Pos SAR / BPBD"],
            ["shelter", "Posko / Shelter"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategoryFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === key
                  ? "bg-[#101D35] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-[#EEF4FC]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama fasilitas..."
          className="h-8 w-full rounded-md border border-slate-300 bg-white px-3 text-xs sm:w-64"
        />
      </div>

      {loading ? (
        <CardSkeleton count={6} />
      ) : loadError ? (
        <ErrorState
          title="Data fasilitas tidak tersedia"
          description={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
          Tidak ada fasilitas yang cocok pada area studi ini.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((fac) => {
            const isFallback =
              fac.dataOrigin === "local_fallback" || fac.source !== "OpenStreetMap (Overpass)";
            return (
              <div
                key={fac.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-xs font-bold text-[#101D35]">{fac.name}</h2>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        fac.exposureLevel === "high_proximity"
                          ? "bg-red-100 text-red-800"
                          : fac.exposureLevel === "watch"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-[#EEF4FC] text-[#173B75]"
                      }`}
                    >
                      {fac.exposureLevel === "high_proximity"
                        ? "Proksimitas Dekat"
                        : fac.exposureLevel === "watch"
                          ? "Waspada"
                          : "Aman"}
                    </span>
                  </div>

                  <p className="mt-1 text-[11px] text-slate-600">
                    {CATEGORY_LABELS[fac.category] ?? fac.category}
                    {fac.nearestHazardKm !== null && fac.nearestHazardKm !== undefined
                      ? ` · ~${fac.nearestHazardKm} km dari ${fac.nearestHazardTitle ?? "bahaya"}`
                      : ""}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        isFallback
                          ? "bg-amber-100 text-amber-900"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {isFallback ? "Fallback Sampel" : "OSM Live"}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {fac.coordinate.lat}, {fac.coordinate.lng}
                    </span>
                  </div>
                </div>

                <div className="mt-3 border-t border-slate-100 pt-2">
                  <Link
                    href={`/georoute?preset=${encodeURIComponent(studyAreaId)}&destLat=${fac.coordinate.lat}&destLng=${fac.coordinate.lng}`}
                    className="inline-flex h-8 w-full items-center justify-center rounded-md bg-[#101D35] text-[11px] font-semibold text-white hover:bg-[#1C3258]"
                  >
                    Jadikan Tujuan di GeoRoute
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
