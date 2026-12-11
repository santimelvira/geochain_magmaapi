"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Crosshair,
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
  const [sourceErrors, setSourceErrors] = useState<SourceError[]>([]);

  const [showHazards, setShowHazards] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showReports, setShowReports] = useState(true);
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
  }, []);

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
  }, [studyAreaId]);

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
  const visibleHazards = useMemo(
    () =>
      showHazards
        ? allHazards.filter((hazard) => hazardFilter === "all" || hazard.category === hazardFilter)
        : [],
    [allHazards, hazardFilter, showHazards]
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
              onChange={(event) => setStudyAreaId(event.target.value)}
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
        <ErrorState key={error.source} title={`Data ${error.source} tidak tersedia`} description={error.message} />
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
                count={feed ? allHazards.length : undefined}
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
              <p className="mt-3 flex items-start gap-2 text-xs leading-5 text-slate-600">
                <Crosshair aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                Klik lokasi pada peta untuk memeriksa informasi geografis yang disediakan MAGMA.
              </p>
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
