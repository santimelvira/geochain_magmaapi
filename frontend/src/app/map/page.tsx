"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { MapLegend } from "@/components/map/MapLegend";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { MapSkeleton, Skeleton } from "@/components/shared/Skeletons";
import { KRB_VOLCANO_ZONES, STUDY_AREA_PRESETS } from "@/constants/attribution";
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
    <MapSkeleton className="h-[540px]" label="Memuat peta OpenStreetMap" />
  ),
});

const HAZARD_OPTIONS: { value: HazardCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua bencana" },
  { value: "volcano", label: "Gunung api" },
  { value: "eruption", label: "Letusan VEN" },
  { value: "earthquake", label: "Gempa bumi" },
  { value: "tsunami", label: "Potensi tsunami" },
  { value: "ground_movement", label: "Gerakan tanah" },
];

const FACILITY_OPTIONS: { value: FacilityCategory | "all"; label: string }[] = [
  { value: "all", label: "Semua fasilitas" },
  { value: "hospital", label: "Rumah sakit" },
  { value: "clinic", label: "Puskesmas / klinik" },
  { value: "fire_station", label: "Pos pemadam" },
  { value: "sar_post", label: "Pos SAR / BPBD" },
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
  { value: "all", label: "Semua status" },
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
    <div className="space-y-3">
      <PageHeader
        eyebrow="GIS · WGS84 (EPSG:4326)"
        title="Peta Bencana Multi-Bahaya & Cek KRB"
        description="Klik titik mana pun pada peta untuk memeriksa status Kawasan Rawan Bencana (KRB) resmi PVMBG."
        action={
          <select
            aria-label="Pilih area studi"
            value={studyAreaId}
            onChange={(event) => setStudyAreaId(event.target.value)}
            className="h-9 rounded-md border border-white/20 bg-[#173B75] px-3 text-xs font-semibold text-white focus:border-blue-300 focus:outline-none"
          >
            {STUDY_AREA_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id} className="bg-[#101D35] text-white">
                {preset.name}
              </option>
            ))}
          </select>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
        >
          Sebagian feed MAGMA gagal dimuat ({feed.failedFeeds.join(", ")}).
        </div>
      )}

      {sourceErrors.map((error) => (
        <ErrorState key={error.source} title={`Data ${error.source} tidak tersedia`} description={error.message} />
      ))}

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 space-y-2">
          <div className="relative h-[540px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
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
              <div
                role="status"
                aria-label="Memuat layer peta"
                className="pointer-events-none absolute left-3 top-3 z-20 rounded border border-slate-200 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-medium text-[#101D35] shadow-sm"
              >
                Memuat lapisan peta...
              </div>
            )}
            {!coreLoading && !osmLoading && !feed && !osm && reports === null && (
              <div className="absolute inset-x-4 top-16 z-20">
                <EmptyState
                  title="Data peta belum tersedia"
                  description="Basemap tetap aktif, namun layer data GEOCHAIN belum berhasil dimuat."
                />
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Basemap © OpenStreetMap contributors. Kedekatan marker tidak membuktikan kerusakan fisik jalan.
          </p>
        </div>

        <aside className="space-y-3">
          <section className="rounded-xl border border-slate-200 bg-white p-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#101D35]">Layer Peta</h2>
            <div className="mt-2.5 space-y-1.5">
              <LayerToggle
                label="Kejadian geologi"
                count={feed ? allHazards.length : undefined}
                loading={coreLoading}
                checked={showHazards}
                onChange={setShowHazards}
              />
              <LayerToggle
                label="Fasilitas publik"
                count={osm?.facilities.length}
                loading={osmLoading}
                checked={showFacilities}
                onChange={setShowFacilities}
              />
              <LayerToggle
                label="Laporan kondisi jalan"
                count={reports?.length}
                loading={coreLoading}
                checked={showReports}
                onChange={setShowReports}
              />
            </div>
            {osm && (
              <p className="mt-2.5 border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                Sumber fasilitas: <strong className="text-slate-700">{osm.source}</strong>
                {osm.isFallback && <span className="text-amber-700"> (fallback lokal)</span>}
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#101D35]">Filter Marker</h2>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <FilterSelect
                id="filter-hazards"
                label="Bencana"
                value={hazardFilter}
                onChange={(value) => setHazardFilter(value as HazardCategory | "all")}
                options={HAZARD_OPTIONS}
              />
              <FilterSelect
                id="filter-facilities"
                label="Fasilitas"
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

          <section className="rounded-xl border border-slate-200 bg-white p-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#101D35]">
              Cek KRB Resmi PVMBG
            </h2>
            {!clickedCoord ? (
              <p className="mt-2 text-xs text-slate-600">
                Klik titik pada peta untuk mengecek zona KRB gunung api, gempa, tsunami, dan longsor.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2 text-xs">
                <p className="rounded bg-[#EEF4FC] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#173B75]">
                  {clickedCoord.lat.toFixed(5)}, {clickedCoord.lng.toFixed(5)}
                </p>
                {krbLoading && <LoadingState title="Memeriksa lokasi" description="Meminta data KRB MAGMA." />}
                {krbError && <ErrorState title="Pemeriksaan gagal" description={krbError} />}
                {krbData && (
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 px-3 text-[11px] text-slate-700">
                    <div className="py-2">
                      <span className="text-slate-500">Wilayah: </span>
                      <strong className="text-[#101D35]">
                        {krbData.kab_kota || "-"}, {krbData.provinsi || "-"}
                      </strong>
                    </div>
                    <div className="py-2">
                      <p className="font-semibold text-[#101D35]">KRB Gunung Api</p>
                      <p>
                        {krbData.volcano
                          ? `${krbData.volcano.namobj ?? "Zona KRB"}${krbData.volcano.remark ? `: ${krbData.volcano.remark}` : ""}`
                          : "Di luar zona KRB gunung api."}
                      </p>
                    </div>
                    <div className="py-2">
                      <p className="font-semibold text-[#101D35]">Gerakan Tanah</p>
                      <p>{krbData.ground_movement?.unsur ?? "Tidak tersedia"}</p>
                    </div>
                    <div className="py-2">
                      <p className="font-semibold text-[#101D35]">KRB Gempa Bumi</p>
                      <p>{krbData.earthquake?.kelas ?? "Tidak tersedia"}</p>
                    </div>
                    <div className="py-2">
                      <p className="font-semibold text-[#101D35]">KRB Tsunami</p>
                      <p>
                        {krbData.tsunami
                          ? `${krbData.tsunami.unsur ?? "Zona KRB Tsunami"}${
                              krbData.tsunami.keterangan ? `: ${krbData.tsunami.keterangan}` : ""
                            }`
                          : "Di luar zona KRB tsunami."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-3.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#101D35]">
              Penjelasan Zona KRB &amp; Radius
            </h2>
            <p className="mt-1.5 text-[11px] leading-4 text-slate-600">
              Zona KRB resmi PVMBG berbeda dari lingkaran radius pembatasan aktivitas maupun sebaran
              abu vulkanik.
            </p>
            <div className="mt-2 space-y-1.5">
              {KRB_VOLCANO_ZONES.map((z) => (
                <div key={z.zone} className="rounded border border-slate-200 bg-[#F8FAFD] p-2 text-[11px]">
                  <div className="flex items-center gap-1.5 font-bold text-[#101D35]">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: z.color }}
                      aria-hidden="true"
                    />
                    <span>
                      {z.zone}: {z.level}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] leading-4 text-slate-600">{z.hazards}</p>
                  <p className="mt-0.5 text-[10px] leading-4 font-medium text-[#173B75]">
                    Akses jalan: {z.roadImpact}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <MapLegend />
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
}

function LayerToggle({ label, count, loading = false, checked, onChange }: LayerToggleProps) {
  const id = `layer-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="flex items-center gap-2 rounded-md border border-slate-200/80 px-2.5 py-2">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-3.5 w-3.5 rounded border-slate-300 text-[#2563EB]"
      />
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer text-xs font-medium text-[#101D35]">
        {label}
      </label>
      {loading ? (
        <Skeleton className="h-4 w-7 rounded" />
      ) : (
        count !== undefined && (
          <span className="rounded bg-[#EEF4FC] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#173B75]">
            {count}
          </span>
        )
      )}
    </div>
  );
}

interface FilterOption<T extends string> {
  value: T;
  label: string;
}

function FilterSelect<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: T;
  onChange: (value: string) => void;
  options: FilterOption<T>[];
}) {
  return (
    <label htmlFor={id} className="block text-[11px] font-semibold text-slate-600">
      {label}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2 text-xs text-[#101D35] focus:border-[#2563EB] focus:outline-none"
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
