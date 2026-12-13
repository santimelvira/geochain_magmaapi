"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Crosshair,
  Navigation,
  ShieldAlert,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { MapLegend } from "@/components/map/MapLegend";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { MapSkeleton, Skeleton } from "@/components/shared/Skeletons";
import { STUDY_AREA_PRESETS } from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import type {
  Coordinate,
  DataAttribution,
  FacilityCategory,
  HazardCategory,
  HazardFeedPayload,
  MagmaLocationAwareness,
  OsmFacilitiesPayload,
  RoadConditionReport,
  RoadReportCategory,
  VerificationStatus,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => (
    <MapSkeleton className="h-[58vh] min-h-[420px] max-h-[760px]" label="Memuat peta OpenStreetMap" />
  ),
});

const HAZARD_OPTIONS: { value: HazardCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua bencana geologi" },
  { value: "volcano", label: "Gunung api" },
  { value: "eruption", label: "Letusan" },
  { value: "earthquake", label: "Gempa bumi" },
  { value: "tsunami", label: "Potensi tsunami" },
  { value: "ground_movement", label: "Gerakan tanah / longsor" },
];

const FACILITY_OPTIONS: { value: FacilityCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua fasilitas" },
  { value: "hospital", label: "Rumah sakit" },
  { value: "clinic", label: "Puskesmas / klinik" },
  { value: "fire_station", label: "Pos pemadam" },
  { value: "shelter", label: "Shelter" },
  { value: "school", label: "Sekolah" },
  { value: "police", label: "Kepolisian" },
  { value: "logistics_hub", label: "Hub logistik" },
];

const REPORT_CATEGORY_OPTIONS: { value: RoadReportCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua kondisi jalan" },
  { value: "road_closed", label: "Jalan ditutup" },
  { value: "landslide_debris", label: "Material longsor" },
  { value: "bridge_damaged", label: "Jembatan rusak" },
  { value: "volcanic_ash_thick", label: "Abu vulkanik" },
  { value: "flooded_lahar", label: "Banjir / lahar" },
  { value: "structural_crack", label: "Retakan / amblesan" },
];

const PROVINCE_ALIASES: Record<string, RegExp> = {
  "Nusa Tenggara Timur": /nusa tenggara timur|\bntt\b|flores|lembata|larantuka|ende|maumere|ruteng|labuanbajo|kupang|alor/i,
  "DI Yogyakarta & Jawa Tengah": /yogyakarta|\bdiy\b|sleman|merapi|jawa tengah|\bjateng\b|magelang|klaten|slamet|dieng|sindoro|sumbing|merbabu/i,
  "Jawa Timur": /jawa timur|\bjatim\b|lumajang|malang|semeru|bromo|ijen|kelud|raung|banyuwangi|pacitan/i,
  "Jawa Barat": /jawa barat|\bjabar\b|bandung|garut|tasikmalaya|cianjur|sukabumi|ciremai|papandayan|guntur|salak|gede|tangkuban/i,
  "Sumatera Barat": /sumatera barat|\bsumbar\b|padang|agam|bukittinggi|marapi|kerinci|talang|tandikat/i,
  "Nusa Tenggara Barat": /nusa tenggara barat|\bntb\b|lombok|sumbawa|bima|rinjani/i,
  "Sumatera Utara": /sumatera utara|\bsumut\b|sinabung|karo|sibayak|toba|nias/i,
  "Sulawesi Utara": /sulawesi utara|\bsulut\b|manado|lokon|soputan|karangetang|ruang|awu|mahawu/i,
  "Maluku Utara": /maluku utara|\bmalut\b|halmahera|gamalama|dukono|ibu|gamkonora|ternate/i,
};

function matchesProvince(region: string, title: string, province: string): boolean {
  if (province === "all") return true;
  const text = `${region} ${title}`;
  const alias = PROVINCE_ALIASES[province];
  if (alias) return alias.test(text);
  return text.toLowerCase().includes(province.toLowerCase());
}

const REPORT_STATUS_OPTIONS: { value: VerificationStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua status laporan" },
  { value: "Pending", label: "Pending" },
  { value: "Needs Confirmation", label: "Needs Confirmation" },
  { value: "Verified", label: "Verified" },
  { value: "Rejected", label: "Rejected" },
  { value: "Expired", label: "Expired" },
];

interface SourceError {
  source: string;
  message: string;
}

export default function MapPage() {
  const [studyAreaId, setStudyAreaId] = useState(STUDY_AREA_PRESETS[0].id);
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[] | null>(null);
  const [coreLoading, setCoreLoading] = useState(true);
  const [osmLoading, setOsmLoading] = useState(true);
  const [coreReloadKey, setCoreReloadKey] = useState(0);
  const [osmReloadKey, setOsmReloadKey] = useState(0);
  const [sourceErrors, setSourceErrors] = useState<SourceError[]>([]);

  const [showHazards, setShowHazards] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showReports, setShowReports] = useState(true);
  const [provinceFilter, setProvinceFilter] = useState<string>(STUDY_AREA_PRESETS[0].province);
  const [hazardFilter, setHazardFilter] = useState<HazardCategory | "all">("all");
  const [facilityFilter, setFacilityFilter] = useState<FacilityCategory | "all">("all");
  const [reportCategoryFilter, setReportCategoryFilter] = useState<RoadReportCategory | "all">("all");
  const [reportStatusFilter, setReportStatusFilter] = useState<VerificationStatus | "all">("all");

  const [clickedCoord, setClickedCoord] = useState<Coordinate | null>(null);
  const [krbData, setKrbData] = useState<MagmaLocationAwareness | null>(null);
  const [krbLoading, setKrbLoading] = useState(false);
  const [krbError, setKrbError] = useState<string | null>(null);

  const activePreset =
    STUDY_AREA_PRESETS.find((preset) => preset.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];

  function handleStudyAreaChange(nextId: string) {
    setStudyAreaId(nextId);
    const nextPreset = STUDY_AREA_PRESETS.find((preset) => preset.id === nextId);
    if (nextPreset) {
      setProvinceFilter(nextPreset.province);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    async function loadCoreData() {
      setCoreLoading(true);
      const [magmaResult, reportsResult] = await Promise.allSettled([
        fetchApiEnvelope<HazardFeedPayload>("/api/magma", controller.signal),
        fetchApiEnvelope<RoadConditionReport[]>("/api/reports", controller.signal),
      ]);

      if (controller.signal.aborted) return;

      const errors: SourceError[] = [];
      if (magmaResult.status === "fulfilled") {
        setFeed(magmaResult.value.data);
        setAttribution(magmaResult.value.attribution ?? null);
      } else {
        errors.push({
          source: "MAGMA",
          message: getErrorMessage(magmaResult.reason, "Gagal memuat kejadian geologi."),
        });
      }

      if (reportsResult.status === "fulfilled") {
        setReports(reportsResult.value.data);
      } else {
        errors.push({
          source: "laporan jalan",
          message: getErrorMessage(reportsResult.reason, "Gagal memuat laporan kondisi jalan."),
        });
      }

      setSourceErrors((current) => [
        ...current.filter((error) => error.source === "infrastruktur"),
        ...errors,
      ]);
      setCoreLoading(false);
    }

    void loadCoreData();
    return () => controller.abort();
  }, [coreReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadFacilities() {
      setOsmLoading(true);
      try {
        const response = await fetchApiEnvelope<OsmFacilitiesPayload>(
          `/api/osm?studyAreaId=${encodeURIComponent(studyAreaId)}`,
          controller.signal
        );
        if (controller.signal.aborted) return;
        setOsm(response.data);
        setSourceErrors((current) => current.filter((error) => error.source !== "infrastruktur"));
      } catch (error) {
        if (controller.signal.aborted) return;
        setSourceErrors((current) => [
          ...current.filter((item) => item.source !== "infrastruktur"),
          {
            source: "infrastruktur",
            message: getErrorMessage(error, "Gagal memuat fasilitas."),
          },
        ]);
      } finally {
        if (!controller.signal.aborted) setOsmLoading(false);
      }
    }

    void loadFacilities();
    return () => controller.abort();
  }, [osmReloadKey, studyAreaId]);

  async function handleInspectLocation(coord: Coordinate) {
    setClickedCoord(coord);
    setKrbLoading(true);
    setKrbData(null);
    setKrbError(null);
    try {
      const response = await fetchApiEnvelope<MagmaLocationAwareness>(
        `/api/magma/location?lat=${encodeURIComponent(coord.lat)}&lng=${encodeURIComponent(coord.lng)}`
      );
      setKrbData(response.data);
    } catch (error) {
      setKrbError(getErrorMessage(error, "Pemeriksaan lokasi gagal."));
    } finally {
      setKrbLoading(false);
    }
  }

  const allHazards = useMemo(
    () =>
      feed
        ? [
            ...feed.volcanoes,
            ...feed.eruptions,
            ...feed.earthquakes,
            ...feed.groundMovements,
          ]
        : [],
    [feed]
  );
  const provinceOptions = useMemo(() => {
    const base = Object.keys(PROVINCE_ALIASES);
    return [
      { value: "all", label: "Semua provinsi (Indonesia)" },
      ...base.map((prov) => ({ value: prov, label: prov })),
    ];
  }, []);

  const visibleHazards = useMemo(
    () =>
      showHazards
        ? allHazards.filter(
            (hazard) =>
              (hazardFilter === "all" || hazard.category === hazardFilter) &&
              matchesProvince(hazard.region, hazard.title, provinceFilter)
          )
        : [],
    [allHazards, hazardFilter, provinceFilter, showHazards]
  );
  const visibleFacilities = useMemo(
    () =>
      showFacilities
        ? (osm?.facilities ?? []).filter(
            (facility) => facilityFilter === "all" || facility.category === facilityFilter
          )
        : [],
    [facilityFilter, osm, showFacilities]
  );
  const visibleReports = useMemo(
    () =>
      showReports
        ? (reports ?? []).filter(
            (report) =>
              (reportCategoryFilter === "all" || report.category === reportCategoryFilter) &&
              (reportStatusFilter === "all" || report.status === reportStatusFilter)
          )
        : [],
    [reportCategoryFilter, reportStatusFilter, reports, showReports]
  );

  const filterEvaluation = useMemo(() => {
    const elevatedVolcanoes = visibleHazards.filter(
      (h) => (h.category === "volcano" && (h.officialLevel ?? 0) >= 2) || h.category === "eruption"
    ).length;
    const quakesAndLandslides = visibleHazards.filter(
      (h) => h.category === "earthquake" || h.category === "tsunami" || h.category === "ground_movement"
    ).length;

    const highProximity = visibleFacilities.filter((f) => f.exposureLevel === "high_proximity").length;
    const watchProximity = visibleFacilities.filter((f) => f.exposureLevel === "watch").length;
    const clearProximity = visibleFacilities.filter(
      (f) => f.exposureLevel === "clear" || f.exposureLevel === "unknown"
    ).length;

    const verifiedReports = visibleReports.filter((r) => r.status === "Verified").length;
    const pendingReports = visibleReports.filter(
      (r) => r.status === "Pending" || r.status === "Needs Confirmation"
    ).length;

    return {
      elevatedVolcanoes,
      quakesAndLandslides,
      highProximity,
      watchProximity,
      clearProximity,
      verifiedReports,
      pendingReports,
    };
  }, [visibleFacilities, visibleHazards, visibleReports]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Overview · GIS"
        title="Disaster Map"
        description="Peta interaktif kejadian geologi, fasilitas publik, dan laporan kondisi jalan. Klik lokasi untuk melihat informasi KRB yang tersedia dari MAGMA."
        action={
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
            Area studi
            <select
              value={studyAreaId}
              onChange={(event) => handleStudyAreaChange(event.target.value)}
              className="min-h-10 max-w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {STUDY_AREA_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
        >
          Sebagian data MAGMA gagal dimuat. Daftar kejadian mungkin tidak lengkap.
        </div>
      )}

      {sourceErrors.map((error) => (
        <ErrorState
          key={error.source}
          title={`Data ${error.source} tidak tersedia`}
          description={error.message}
          onRetry={() => {
            setSourceErrors((current) => current.filter((item) => item.source !== error.source));
            if (error.source === "infrastruktur") {
              setOsmLoading(true);
              setOsmReloadKey((key) => key + 1);
            } else {
              setCoreLoading(true);
              setCoreReloadKey((key) => key + 1);
            }
          }}
        />
      ))}

      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-3">
          <div className="relative h-[58vh] min-h-[420px] max-h-[760px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm sm:h-[640px]">
            <GeoChainMap
              center={activePreset.center}
              zoom={activePreset.zoom}
              hazards={visibleHazards}
              facilities={visibleFacilities}
              reports={visibleReports}
              onMapClick={handleInspectLocation}
              heightClass="h-full"
              showRouteLegend={false}
            />
            {(coreLoading || osmLoading) && (
              <div role="status" aria-label="Memuat layer peta" className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow-sm">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
            )}
            {!coreLoading && !osmLoading && !feed && !osm && reports === null && (
              <div className="absolute inset-x-4 top-16 z-20">
                <EmptyState
                  title="Data peta belum tersedia"
                  description="Basemap tetap dapat digunakan, tetapi layer data GEOCHAIN belum berhasil dimuat."
                />
              </div>
            )}
          </div>
          <p className="text-[11px] leading-5 text-slate-500">
            Basemap © OpenStreetMap contributors. Marker kejadian dan paparan tidak menunjukkan
            kerusakan jalan secara otomatis.
          </p>

          <section
            aria-label="Ringkasan evaluasi data terfilter"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-950">
                Hasil Evaluasi Data Terfilter
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                {provinceFilter === "all" ? "Semua Provinsi" : provinceFilter} · {activePreset.name}
              </span>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <p className="font-semibold text-slate-700">Kejadian Geologi (MAGMA)</p>
                <p className="mt-1 text-lg font-extrabold text-slate-950 tabular-nums">
                  {visibleHazards.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Gunung api Level &ge; II / letusan: <strong>{filterEvaluation.elevatedVolcanoes}</strong> ·
                  Gempa/longsor: <strong>{filterEvaluation.quakesAndLandslides}</strong>
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <p className="font-semibold text-slate-700">Proksimitas Fasilitas (OSM)</p>
                <p className="mt-1 text-lg font-extrabold text-slate-950 tabular-nums">
                  {visibleFacilities.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  <span className="font-semibold text-red-700">
                    Tinggi: {filterEvaluation.highProximity}
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold text-amber-700">
                    Pantau: {filterEvaluation.watchProximity}
                  </span>{" "}
                  · Di luar ambang: <strong>{filterEvaluation.clearProximity}</strong>
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                <p className="font-semibold text-slate-700">Laporan Jalan (GeoTrust)</p>
                <p className="mt-1 text-lg font-extrabold text-slate-950 tabular-nums">
                  {visibleReports.length}
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  <span className="font-semibold text-red-700">
                    Verified: {filterEvaluation.verifiedReports}
                  </span>{" "}
                  ·{" "}
                  <span className="font-semibold text-amber-700">
                    Perlu cek: {filterEvaluation.pendingReports}
                  </span>
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <SectionHeader
              title="Layer peta"
              description="Aktifkan jenis informasi yang ingin ditampilkan."
            />
            <div className="mt-3 space-y-2.5">
              <LayerToggle
                label="Kejadian geologi"
                count={feed ? visibleHazards.length : undefined}
                loading={coreLoading}
                checked={showHazards}
                onChange={setShowHazards}
                icon={AlertTriangle}
              />
              <LayerToggle
                label="Fasilitas publik"
                count={osm?.facilities.length}
                loading={osmLoading}
                checked={showFacilities}
                onChange={setShowFacilities}
                icon={Building2}
              />
              <LayerToggle
                label="Laporan kondisi jalan"
                count={reports?.length}
                loading={coreLoading}
                checked={showReports}
                onChange={setShowReports}
                icon={ShieldAlert}
              />
              <div className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 opacity-75">
                <input id="layer-roads" type="checkbox" disabled className="mt-0.5 h-4 w-4" />
                <label htmlFor="layer-roads" className="min-w-0 text-xs text-slate-600">
                  <span className="block font-medium">Jaringan jalan</span>
                  <span className="mt-0.5 block text-[10px] leading-4">
                    Belum tersedia pada kontrak endpoint peta saat ini.
                  </span>
                </label>
                <span className="ml-auto shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                  Planned
                </span>
              </div>
            </div>
            {osm && (
              <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] leading-4 text-slate-500">
                Sumber fasilitas: <strong>{osm.source}</strong>
                {osm.isFallback && <span className="text-amber-800"> · fallback lokal</span>}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <SectionHeader title="Filter data" description="Filter hanya memengaruhi marker yang ditampilkan." />
            <div className="mt-3 space-y-3">
              <FilterSelect
                id="filter-province"
                label="Filter provinsi"
                value={provinceFilter}
                onChange={setProvinceFilter}
                options={provinceOptions}
              />
              <FilterSelect
                id="filter-hazards"
                label="Jenis bencana"
                value={hazardFilter}
                onChange={(value) => setHazardFilter(value as HazardCategory | "all")}
                options={HAZARD_OPTIONS}
              />
              <FilterSelect
                id="filter-facilities"
                label="Kategori fasilitas"
                value={facilityFilter}
                onChange={(value) => setFacilityFilter(value as FacilityCategory | "all")}
                options={FACILITY_OPTIONS}
              />
              <FilterSelect
                id="filter-road-condition"
                label="Kondisi jalan"
                value={reportCategoryFilter}
                onChange={(value) => setReportCategoryFilter(value as RoadReportCategory | "all")}
                options={REPORT_CATEGORY_OPTIONS}
              />
              <FilterSelect
                id="filter-report-status"
                label="Status laporan"
                value={reportStatusFilter}
                onChange={(value) => setReportStatusFilter(value as VerificationStatus | "all")}
                options={REPORT_STATUS_OPTIONS}
              />
            </div>
          </section>

          <MapLegend />

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <SectionHeader
              title="Pemeriksaan lokasi"
              description="Pilih titik di peta untuk meminta konteks KRB resmi."
            />
            {!clickedCoord ? (
              <div className="mt-3 space-y-2.5 text-xs leading-5 text-slate-600">
                <p className="flex items-start gap-2">
                  <Crosshair aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                  Klik lokasi pada peta untuk memeriksa informasi KRB I/II/III resmi yang disediakan MAGMA.
                </p>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-[11px] leading-4 text-slate-600">
                  <p className="font-semibold text-slate-800">Perbedaan Zona KRB PVMBG:</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    <li><strong>KRB III:</strong> Kawasan paling dekat kawah (awan panas, aliran lava, gas beracun).</li>
                    <li><strong>KRB II:</strong> Berpotensi terlanda awan panas, aliran lava, &amp; lontaran batu.</li>
                    <li><strong>KRB I:</strong> Berpotensi terlanda lahar &amp; hujan abu lebat.</li>
                  </ul>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Zona KRB berbeda dengan lingkaran radius larangan aktivitas dan peta sebaran abu.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="rounded-md bg-slate-50 px-2.5 py-2 font-mono text-[11px] text-slate-700">
                  {clickedCoord.lat.toFixed(5)}, {clickedCoord.lng.toFixed(5)}
                </p>
                {krbLoading && <LoadingState title="Memeriksa lokasi" description="Meminta data dari MAGMA." />}
                {krbError && <ErrorState title="Pemeriksaan lokasi gagal" description={krbError} />}
                {krbData && (
                  <div className="space-y-2 text-xs text-slate-700">
                    <p>
                      <span className="text-slate-500">Wilayah:</span>{" "}
                      <strong>{krbData.kab_kota || "Tidak tersedia"}, {krbData.provinsi || "Tidak tersedia"}</strong>
                    </p>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-slate-900">KRB gunung api</p>
                      <p className="mt-1">
                        {krbData.volcano
                          ? `${krbData.volcano.namobj ?? "Informasi tersedia"}${krbData.volcano.remark ? ` — ${krbData.volcano.remark}` : ""}`
                          : "Tidak berada di zona KRB gunung api."}
                      </p>
                      {krbData.volcano_advisory?.remark && (
                        <p className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
                          Overlay provisi (bukan level KRB): {krbData.volcano_advisory.remark}
                        </p>
                      )}
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-slate-900">Gerakan tanah / tanah longsor</p>
                      <p className="mt-1">
                        {krbData.ground_movement?.unsur ?? "Informasi tidak tersedia"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-slate-900">KRB gempa bumi</p>
                      <p className="mt-1">
                        {krbData.earthquake?.kelas ?? "Informasi tidak tersedia"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-slate-900">KRB tsunami</p>
                      <p className="mt-1">
                        {krbData.tsunami
                          ? `${krbData.tsunami.unsur ?? "Zona KRB Tsunami"}${
                              krbData.tsunami.keterangan ? ` — ${krbData.tsunami.keterangan}` : ""
                            }`
                          : "Tidak berada di zona KRB tsunami yang terpetakan."}
                      </p>
                    </div>
                    <p className="flex items-start gap-1.5 text-[11px] leading-4 text-amber-800">
                      <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Informasi bahaya geografis bukan bukti kondisi kerusakan jalan.
                    </p>
                    <Link
                      href={`/georoute?preset=${encodeURIComponent(studyAreaId)}&destLat=${clickedCoord.lat}&destLng=${clickedCoord.lng}`}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-600"
                    >
                      <Navigation aria-hidden="true" className="h-3.5 w-3.5" />
                      Rencanakan Rute ke Titik Ini (GeoRoute)
                    </Link>
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

interface LayerToggleProps {
  label: string;
  count?: number;
  loading?: boolean;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon: typeof AlertTriangle;
}

function LayerToggle({ label, count, loading = false, checked, onChange, icon: Icon }: LayerToggleProps) {
  const id = `layer-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-2.5">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
      />
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-xs font-medium text-slate-700">
        {label}
      </label>
      {loading ? (
        <Skeleton className="h-4 w-8 rounded-full" />
      ) : count !== undefined && (
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600">
          {count}
        </span>
      )}
    </div>
  );
}

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface FilterSelectProps<T extends string> {
  id: string;
  label: string;
  value: T;
  onChange: (value: string) => void;
  options: FilterOption<T>[];
}

function FilterSelect<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
}: FilterSelectProps<T>) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-slate-700">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
