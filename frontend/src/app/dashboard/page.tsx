"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Map as MapIcon,
  Navigation,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { MapSkeleton, Skeleton, StatCardsSkeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ROAD_CATEGORY_LABELS, STUDY_AREA_PRESETS } from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import type {
  DataAttribution,
  HazardFeedPayload,
  NormalizedHazardEvent,
  OsmFacilitiesPayload,
  PublicFacility,
  RoadConditionReport,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => (
    <MapSkeleton className="h-[300px] sm:h-[360px]" label="Memuat peta OpenStreetMap" />
  ),
});

interface SourceError {
  source: string;
  message: string;
}

function getEvents(feed: HazardFeedPayload | null): NormalizedHazardEvent[] {
  if (!feed) return [];
  return [
    ...feed.volcanoes,
    ...feed.eruptions,
    ...feed.earthquakes,
    ...feed.groundMovements,
  ].sort((a, b) => {
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return timeB - timeA;
  });
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date) + " WIB";
}

function eventCategoryLabel(category: NormalizedHazardEvent["category"]): string {
  const labels: Record<NormalizedHazardEvent["category"], string> = {
    volcano: "Gunung api",
    eruption: "Letusan",
    earthquake: "Gempa bumi",
    tsunami: "Gempa & potensi tsunami",
    ground_movement: "Gerakan tanah / longsor",
  };
  return labels[category];
}

function facilityCount(
  facilities: PublicFacility[] | undefined,
  category: PublicFacility["category"]
): number | string {
  return facilities ? facilities.filter((facility) => facility.category === category).length : "—";
}

const DASHBOARD_PROVINCE_ALIASES: Record<string, RegExp> = {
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

function matchesDashboardProvince(event: NormalizedHazardEvent, province: string): boolean {
  if (province === "all") return true;
  const text = `${event.region} ${event.title}`;
  const alias = DASHBOARD_PROVINCE_ALIASES[province];
  return alias ? alias.test(text) : text.toLowerCase().includes(province.toLowerCase());
}

export default function DashboardPage() {
  const [studyAreaId, setStudyAreaId] = useState(STUDY_AREA_PRESETS[0].id);
  const [provinceFilter, setProvinceFilter] = useState<string>(STUDY_AREA_PRESETS[0].province);
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[] | null>(null);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceErrors, setSourceErrors] = useState<SourceError[]>([]);

  const loadAll = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setSourceErrors([]);
    const [magmaResult, reportsResult, osmResult] = await Promise.allSettled([
      fetchApiEnvelope<HazardFeedPayload>("/api/magma", signal),
      fetchApiEnvelope<RoadConditionReport[]>("/api/reports", signal),
      fetchApiEnvelope<OsmFacilitiesPayload>(
        `/api/osm?studyAreaId=${encodeURIComponent(studyAreaId)}`,
        signal
      ),
    ]);

    if (signal?.aborted) return;

    const errors: SourceError[] = [];
    if (magmaResult.status === "fulfilled") {
      setFeed(magmaResult.value.data);
      setAttribution(magmaResult.value.attribution ?? null);
    } else {
      errors.push({
        source: "MAGMA",
        message: getErrorMessage(magmaResult.reason, "Gagal memuat data kejadian."),
      });
    }

    if (reportsResult.status === "fulfilled") {
      setReports(reportsResult.value.data);
    } else {
      errors.push({
        source: "laporan jalan",
        message: getErrorMessage(reportsResult.reason, "Gagal memuat laporan jalan."),
      });
    }

    if (osmResult.status === "fulfilled") {
      setOsm(osmResult.value.data);
    } else {
      errors.push({
        source: "infrastruktur",
        message: getErrorMessage(osmResult.reason, "Gagal memuat data fasilitas."),
      });
    }

    setSourceErrors(errors);
    setLoading(false);
  }, [studyAreaId]);

  useEffect(() => {
    const controller = new AbortController();
    void loadAll(controller.signal);
    return () => controller.abort();
  }, [loadAll]);

  const allEvents = useMemo(() => getEvents(feed), [feed]);
  const events = useMemo(
    () => allEvents.filter((event) => matchesDashboardProvince(event, provinceFilter)),
    [allEvents, provinceFilter]
  );
  const recentEvents = events.slice(0, 4);
  const recentReports = useMemo(
    () =>
      [...(reports ?? [])]
        .sort((a, b) => Date.parse(b.reportedAt) - Date.parse(a.reportedAt))
        .slice(0, 5),
    [reports]
  );
  const verifiedCount = reports?.filter((report) => report.status === "Verified").length;
  const inspectionCount = reports?.filter(
    (report) => report.status === "Pending" || report.status === "Needs Confirmation"
  ).length;
  const studyArea =
    STUDY_AREA_PRESETS.find((preset) => preset.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Overview · Emergency Operations"
        title="Dashboard Komando Tanggap Darurat"
        description="Pantau kejadian geologi, laporan akses, dan fasilitas dari data yang tersedia. Informasi ini mendukung keputusan petugas dan bukan jaminan keselamatan rute."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter provinsi"
              value={provinceFilter}
              onChange={(event) => setProvinceFilter(event.target.value)}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <option value="all">Semua Provinsi</option>
              {Object.keys(DASHBOARD_PROVINCE_ALIASES).map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
            <select
              aria-label="Pilih area studi"
              value={studyAreaId}
              onChange={(event) => {
                const nextId = event.target.value;
                setStudyAreaId(nextId);
                const nextPreset = STUDY_AREA_PRESETS.find((preset) => preset.id === nextId);
                if (nextPreset) setProvinceFilter(nextPreset.province);
              }}
              className="min-h-10 max-w-[230px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {STUDY_AREA_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Muat ulang
            </button>
          </div>
        }
      />

      <AttributionBanner attribution={attribution} />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
        >
          Sebagian data MAGMA gagal dimuat. Daftar kejadian mungkin tidak lengkap.
        </div>
      )}

      {sourceErrors.length > 0 && (
        <div className="space-y-2">
          {sourceErrors.map((error) => (
            <ErrorState
              key={error.source}
              title={`Data ${error.source} tidak tersedia`}
              description={error.message}
              onRetry={() => void loadAll()}
            />
          ))}
        </div>
      )}

      <section aria-label="Statistik ringkasan">
        {loading ? (
          <div role="status" aria-label="Memuat statistik ringkasan" aria-busy="true">
            <StatCardsSkeleton />
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Kejadian bencana"
          value={feed ? events.length : "—"}
          detail={feed ? "Kejadian geologi pada feed MAGMA yang diterima" : "Data kejadian belum tersedia"}
          icon={Activity}
          tone="red"
          href="/map"
        />
        <StatCard
          label="Laporan kondisi jalan"
          value={reports ? reports.length : "—"}
          detail={reports ? "Laporan yang tersedia pada GeoTrust" : "Data laporan belum tersedia"}
          icon={ClipboardList}
          tone="blue"
          href="/geotrust"
        />
        <StatCard
          label="Laporan terverifikasi"
          value={verifiedCount ?? "—"}
          detail="Hanya laporan Verified yang dapat menjadi dasar penghindaran"
          icon={CheckCircle2}
          tone="green"
          href="/geotrust"
        />
        <StatCard
          label="Akses perlu diperiksa"
          value={inspectionCount ?? "—"}
          detail="Jumlah laporan Pending atau Needs Confirmation, bukan jumlah segmen jalan"
          icon={ShieldAlert}
          tone="amber"
          href="/geotrust"
        />
          </div>
        )}
      </section>

      <section className="grid gap-5 2xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.9fr)]">
        <div className="min-w-0 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5">
          <SectionHeader
            title="Ikhtisar peta"
            description={`${studyArea.name} · Peta dan marker memakai sumber yang tersedia`}
            action={
              <Link
                href="/map"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Buka peta <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="relative mt-4 h-[300px] overflow-hidden rounded-lg border border-slate-200 sm:h-[360px]">
            <GeoChainMap
              center={studyArea.center}
              zoom={studyArea.zoom - 1}
              hazards={events}
              facilities={osm?.facilities ?? []}
              reports={reports ?? []}
              heightClass="h-full"
              showRouteLegend={false}
            />
            {loading && (
              <div role="status" aria-label="Memuat data GEOCHAIN" className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs font-medium text-slate-700 shadow-sm">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-24" />
              </div>
            )}
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">
            Basemap © OpenStreetMap contributors. Kedekatan marker kejadian tidak membuktikan
            kondisi kerusakan jalan.
          </p>
        </div>

        <div className="min-w-0 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5">
          <SectionHeader
            title="Ikhtisar kejadian terbaru"
            description="Informasi resmi ditampilkan sesuai data sumber yang diterima."
            action={
              <Link href="/map" className="text-xs font-semibold text-blue-700 hover:text-blue-900">
                Peta <ArrowRight aria-hidden="true" className="inline h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {loading && !feed ? (
              <TableSkeleton rows={3} />
            ) : sourceErrors.some((error) => error.source === "MAGMA") && !feed ? (
              <EmptyState
                title="Data kejadian tidak tersedia"
                description="Coba muat ulang setelah layanan MAGMA dapat diakses."
              />
            ) : recentEvents.length === 0 ? (
              <EmptyState
                title="Belum ada kejadian untuk ditampilkan"
                description="Feed yang diterima tidak berisi kejadian pada saat ini."
              />
            ) : (
              recentEvents.map((event) => (
                <article key={`${event.category}-${event.id}`} className="rounded-lg border border-slate-200 p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{event.title}</p>
                      <p className="mt-1 text-xs text-slate-600">{event.region}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">
                      {eventCategoryLabel(event.category)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{formatDate(event.publishedAt)}</span>
                    <span className="font-medium text-slate-600">Sumber: MAGMA Indonesia, PVMBG</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-600">
                    {event.summary || event.officialStatus}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
        <div className="min-w-0 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5">
          <SectionHeader
            title="Laporan kondisi jalan terbaru"
            description="Laporan yang belum diverifikasi adalah peringatan, bukan penutupan resmi."
            action={
              <Link
                href="/geotrust"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
              >
                Buka GeoTrust <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="mt-4 space-y-2.5">
            {loading && reports === null ? (
              <TableSkeleton rows={3} />
            ) : reports === null ? (
              <EmptyState title="Laporan belum tersedia" description="Layanan laporan tidak dapat dimuat." />
            ) : recentReports.length === 0 ? (
              <EmptyState title="Belum ada laporan kondisi jalan" />
            ) : (
              recentReports.map((report, index) => (
                <Link
                  key={report.id}
                  href="/geotrust"
                  className={`block rounded-lg border p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    index === 0 ? "border-blue-200 bg-blue-50/50" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900">{report.roadName}</p>
                      {report.status === "Pending" && (
                        <span className="shrink-0 rounded-full bg-blue-700 px-2 py-0.5 text-[9px] font-bold tracking-wide text-white">
                          NEW
                        </span>
                      )}
                    </div>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600">{report.description}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {report.reportedBy.name} · {report.reportedBy.agency}
                    </span>
                    <span>
                      {ROAD_CATEGORY_LABELS[report.category] ?? report.category} ·{" "}
                      {formatDate(report.reportedAt)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5">
          <SectionHeader
            title="Ringkasan infrastruktur"
            description="Jumlah fasilitas berdasarkan data yang diterima dari area studi."
            action={
              <Link href="/infrastructure" className="text-xs font-semibold text-blue-700 hover:text-blue-900">
                Lihat fasilitas <ArrowRight aria-hidden="true" className="inline h-3.5 w-3.5" />
              </Link>
            }
          />
          {loading && !osm ? (
            <div className="mt-4">
              <div role="status" aria-label="Memuat fasilitas" aria-busy="true" className="grid grid-cols-2 gap-3">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-20 rounded-xl" />
                ))}
              </div>
            </div>
          ) : !osm ? (
            <div className="mt-4">
              <EmptyState title="Data fasilitas belum tersedia" description="Jumlah fasilitas tidak ditampilkan tanpa data sumber." />
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <FacilityMetric label="Rumah sakit" value={facilityCount(osm.facilities, "hospital")} icon={Building2} />
              <FacilityMetric label="Puskesmas / klinik" value={facilityCount(osm.facilities, "clinic")} icon={Activity} />
              <FacilityMetric label="Pos pemadam" value={facilityCount(osm.facilities, "fire_station")} icon={ShieldAlert} />
              <FacilityMetric label="Fasilitas SAR" value="—" icon={Navigation} detail="Kategori belum tersedia pada kontrak fasilitas" />
            </div>
          )}
          {osm && (
            <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              Sumber: <span className="font-semibold">{osm.source}</span>
              {osm.isFallback && (
                <span className="ml-1 font-semibold text-amber-700">· fallback, bukan data OSM langsung</span>
              )}
            </p>
          )}
          {sourceErrors.length > 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-[11px] text-amber-800">
              <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
              Sebagian sumber data belum tersedia.
            </p>
          )}
        </div>
      </section>

    </div>
  );
}

interface FacilityMetricProps {
  label: string;
  value: number | string;
  icon: typeof Building2;
  detail?: string;
}

function FacilityMetric({ label, value, icon: Icon, detail }: FacilityMetricProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
        <Icon aria-hidden="true" className="h-4 w-4 text-blue-700" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold tabular-nums text-slate-950">{value}</p>
      {detail && <p className="mt-1 text-[10px] leading-4 text-slate-500">{detail}</p>}
    </div>
  );
}
