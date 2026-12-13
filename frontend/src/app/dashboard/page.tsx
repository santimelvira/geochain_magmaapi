"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, RefreshCw } from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { ScenarioDataBadge } from "@/components/shared/ScenarioDataBadge";
import { MapSkeleton, StatCardsSkeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  MAGMA_ATTRIBUTION_SOURCE,
  MAGMA_OFFICIAL_URL,
  ROAD_CATEGORY_LABELS,
  STUDY_AREA_PRESETS,
} from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import { isScenarioReport } from "@/utils/reportData";
import type {
  AidDispatchOrder,
  DataAttribution,
  HazardFeedPayload,
  NormalizedHazardEvent,
  OsmFacilitiesPayload,
  RoadConditionReport,
  SessionUser,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => <MapSkeleton className="h-[340px]" label="Memuat peta OpenStreetMap" />,
});

interface SourceError {
  source: string;
  message: string;
}

type CapSeverity = "Extreme" | "Severe" | "Moderate" | "Minor";
type CapUrgency = "Immediate" | "Expected" | "Future";
type HazardFilter = "all" | "volcano" | "seismic" | "landslide";

interface CapClassification {
  severity: CapSeverity;
  urgency: CapUrgency;
  badgeClass: string;
  barClass: string;
}

function classifyCapAlert(event: NormalizedHazardEvent): CapClassification {
  if (event.category === "tsunami" || event.metadata.hasTsunamiPotential) {
    return {
      severity: "Extreme",
      urgency: "Immediate",
      badgeClass: "border-red-300 bg-red-50 text-red-900",
      barClass: "border-l-red-600",
    };
  }
  if (event.category === "volcano") {
    const level = event.officialLevel ?? 1;
    if (level >= 4) {
      return {
        severity: "Extreme",
        urgency: "Immediate",
        badgeClass: "border-red-300 bg-red-50 text-red-900",
        barClass: "border-l-red-600",
      };
    }
    if (level === 3) {
      return {
        severity: "Severe",
        urgency: "Immediate",
        badgeClass: "border-orange-300 bg-orange-50 text-orange-900",
        barClass: "border-l-orange-600",
      };
    }
    if (level === 2) {
      return {
        severity: "Moderate",
        urgency: "Expected",
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
        barClass: "border-l-amber-500",
      };
    }
  }
  if (event.category === "eruption") {
    return {
      severity: "Severe",
      urgency: "Immediate",
      badgeClass: "border-orange-300 bg-orange-50 text-orange-900",
      barClass: "border-l-orange-600",
    };
  }
  if (event.category === "earthquake") {
    const mag = event.metadata.magnitude ?? 0;
    if (mag >= 6.5) {
      return {
        severity: "Extreme",
        urgency: "Immediate",
        badgeClass: "border-red-300 bg-red-50 text-red-900",
        barClass: "border-l-red-600",
      };
    }
    if (mag >= 5.5) {
      return {
        severity: "Severe",
        urgency: "Immediate",
        badgeClass: "border-orange-300 bg-orange-50 text-orange-900",
        barClass: "border-l-orange-600",
      };
    }
    if (mag >= 4.5) {
      return {
        severity: "Moderate",
        urgency: "Expected",
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
        barClass: "border-l-amber-500",
      };
    }
  }
  if (event.category === "ground_movement") {
    if (event.metadata.landslideLevel === "tinggi") {
      return {
        severity: "Severe",
        urgency: "Immediate",
        badgeClass: "border-orange-300 bg-orange-50 text-orange-900",
        barClass: "border-l-orange-600",
      };
    }
    if (event.metadata.landslideLevel === "menengah") {
      return {
        severity: "Moderate",
        urgency: "Expected",
        badgeClass: "border-amber-300 bg-amber-50 text-amber-900",
        barClass: "border-l-amber-500",
      };
    }
  }
  return {
    severity: "Minor",
    urgency: "Future",
    badgeClass: "border-blue-200 bg-[#EEF4FC] text-[#173B75]",
    barClass: "border-l-[#2563EB]",
  };
}

function getEvents(feed: HazardFeedPayload | null): NormalizedHazardEvent[] {
  if (!feed) return [];
  return [
    ...feed.eruptions,
    ...feed.earthquakes,
    ...feed.groundMovements,
    ...feed.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2),
  ].sort((a, b) => {
    const timeA = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const timeB = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    return timeB - timeA;
  });
}

function getAllMapEvents(feed: HazardFeedPayload | null): NormalizedHazardEvent[] {
  if (!feed) return [];
  return [
    ...feed.volcanoes,
    ...feed.eruptions,
    ...feed.earthquakes,
    ...feed.groundMovements,
  ];
}

function formatWib(value: string | null | undefined): string {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Waktu tidak tersedia";
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

function eventCategoryLabel(category: NormalizedHazardEvent["category"]): string {
  const labels: Record<NormalizedHazardEvent["category"], string> = {
    volcano: "Gunung Api",
    eruption: "Letusan VEN",
    earthquake: "Gempa Bumi",
    tsunami: "Tsunami",
    ground_movement: "Longsor",
  };
  return labels[category];
}

export default function DashboardPage() {
  const [studyAreaId, setStudyAreaId] = useState<string>(STUDY_AREA_PRESETS[0].id);
  const [hazardFilter, setHazardFilter] = useState<HazardFilter>("all");
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[] | null>(null);
  const [dispatches, setDispatches] = useState<AidDispatchOrder[] | null>(null);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [userRole, setUserRole] = useState<SessionUser["role"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceErrors, setSourceErrors] = useState<SourceError[]>([]);

  const studyArea = useMemo(
    () => STUDY_AREA_PRESETS.find((preset) => preset.id === studyAreaId) ?? STUDY_AREA_PRESETS[0],
    [studyAreaId]
  );

  const fetchAll = useCallback(async (areaId: string, signal?: AbortSignal) => {
    let resolvedRole: SessionUser["role"] | null = null;
    try {
      const authRes = await fetch("/api/auth/login", { cache: "no-store", signal });
      if (authRes.ok) {
        const authJson = (await authRes.json()) as { data?: { user?: SessionUser | null } };
        resolvedRole = authJson.data?.user?.role ?? null;
      }
    } catch {
      if (signal?.aborted) return null;
    }

    const [magmaResult, reportsResult, osmResult] = await Promise.allSettled([
      fetchApiEnvelope<HazardFeedPayload>("/api/magma", signal),
      fetchApiEnvelope<RoadConditionReport[]>("/api/reports", signal),
      fetchApiEnvelope<OsmFacilitiesPayload>(
        `/api/osm?studyAreaId=${encodeURIComponent(areaId)}`,
        signal
      ),
    ]);

    const dispatchResult =
      resolvedRole === "verifier"
        ? await Promise.allSettled([
            fetchApiEnvelope<{ orders: AidDispatchOrder[] }>("/api/dispatches", signal),
          ]).then(([res]) => res)
        : null;

    if (signal?.aborted) return null;

    return { resolvedRole, magmaResult, reportsResult, osmResult, dispatchResult };
  }, []);

  const applyResults = useCallback(
    ({
      resolvedRole,
      magmaResult,
      reportsResult,
      osmResult,
      dispatchResult,
    }: NonNullable<Awaited<ReturnType<typeof fetchAll>>>) => {
      setUserRole(resolvedRole);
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

      if (resolvedRole !== "verifier") {
        setDispatches(null);
      } else if (dispatchResult?.status === "fulfilled") {
        setDispatches(dispatchResult.value.data.orders);
      }

      setSourceErrors(errors);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchAll(studyAreaId, controller.signal).then((results) => {
      if (results) applyResults(results);
    });
    return () => controller.abort();
  }, [applyResults, fetchAll, studyAreaId]);

  function handleRefresh() {
    setLoading(true);
    setSourceErrors([]);
    void fetchAll(studyAreaId).then((results) => {
      if (results) applyResults(results);
    });
  }

  function handleStudyAreaChange(nextAreaId: string) {
    setLoading(true);
    setSourceErrors([]);
    setStudyAreaId(nextAreaId);
  }

  const prioritizedEvents = useMemo(() => getEvents(feed), [feed]);
  const mapEvents = useMemo(() => getAllMapEvents(feed), [feed]);

  const filteredEvents = useMemo(() => {
    return prioritizedEvents
      .filter((ev) => {
        if (hazardFilter === "volcano") return ev.category === "volcano" || ev.category === "eruption";
        if (hazardFilter === "seismic") return ev.category === "earthquake" || ev.category === "tsunami";
        if (hazardFilter === "landslide") return ev.category === "ground_movement";
        return true;
      })
      .slice(0, 12);
  }, [prioritizedEvents, hazardFilter]);

  const severityCounts = useMemo(() => {
    const counts: Record<CapSeverity, number> = { Extreme: 0, Severe: 0, Moderate: 0, Minor: 0 };
    for (const ev of prioritizedEvents) {
      counts[classifyCapAlert(ev).severity] += 1;
    }
    return counts;
  }, [prioritizedEvents]);

  const activeDispatches = useMemo(
    () =>
      (dispatches ?? [])
        .filter((d) => d.status !== "Delivered" && d.status !== "Cancelled")
        .slice(0, 4),
    [dispatches]
  );

  const recentReports = useMemo(
    () =>
      [...(reports ?? [])]
        .sort((a, b) => Date.parse(b.reportedAt) - Date.parse(a.reportedAt))
        .slice(0, 5),
    [reports]
  );

  const scenarioReportCount = reports?.filter(isScenarioReport).length ?? 0;
  const activeDispatchCount =
    dispatches?.filter((d) => d.status !== "Delivered" && d.status !== "Cancelled").length ?? null;
  const verifiedCount = reports?.filter((r) => r.status === "Verified").length ?? null;
  const inspectionCount =
    reports?.filter(
      (report) => report.status === "Pending" || report.status === "Needs Confirmation"
    ).length ?? null;

  return (
    <div className="space-y-4">
      {/* 1. COMPACT COMMAND BAR + INTEGRATED PVMBG ATTRIBUTION */}
      <header className="rounded-xl border border-slate-800 bg-[#101D35] px-4 py-3 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
              Dashboard Operasi Tanggap Darurat
            </h1>
            <span className="font-mono text-[10px] text-blue-200">
              OASIS CAP v1.2 · ISO 22324 · WGS84
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="dashboard-study-area" className="sr-only">
              Pilih area studi
            </label>
            <select
              id="dashboard-study-area"
              value={studyAreaId}
              onChange={(e) => handleStudyAreaChange(e.target.value)}
              className="h-8 rounded-md border border-white/20 bg-[#173B75] px-2.5 text-xs font-semibold text-white focus:border-blue-300 focus:outline-none"
            >
              {STUDY_AREA_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id} className="bg-[#101D35] text-white">
                  {preset.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-white px-3 text-xs font-semibold text-[#101D35] transition hover:bg-blue-50 disabled:opacity-60"
            >
              <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {loading ? "Memuat..." : "Muat Ulang"}
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/15 pt-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
            Extreme <strong>{feed ? severityCounts.Extreme : "-"}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <span className="h-2 w-2 rounded-full bg-orange-500" aria-hidden="true" />
            Severe <strong>{feed ? severityCounts.Severe : "-"}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
            <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            Moderate <strong>{feed ? severityCounts.Moderate : "-"}</strong>
          </span>

          <span className="text-white/30">|</span>

          <span className="text-blue-100">
            Sumber:{" "}
            <a
              href={attribution?.officialPortalUrl ?? MAGMA_OFFICIAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-white underline-offset-2 hover:underline"
            >
              {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE} ↗
            </a>
          </span>

          {attribution?.isStale && (
            <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#101D35]">
              CACHE KEDALUWARSA
            </span>
          )}

          <span className="ml-auto font-mono text-[10px] text-blue-200">
            Update: {formatWib(attribution?.fetchedAt)}
          </span>
        </div>
      </header>

      <AttributionBanner attribution={attribution} compact />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
        >
          Sebagian feed MAGMA gagal dimuat ({feed.failedFeeds.join(", ")}).
        </div>
      )}

      {reports && scenarioReportCount > 0 && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>{scenarioReportCount} laporan bertanda Data skenario.</strong> Angka ringkasan
            mencakup data ini; laporan skenario juga ditandai pada daftar dan peta.
          </p>
        </div>
      )}

      {sourceErrors.length > 0 && (
        <div className="space-y-2">
          {sourceErrors.map((err) => (
            <ErrorState
              key={err.source}
              title={`Data ${err.source} tidak tersedia`}
              description={err.message}
              onRetry={handleRefresh}
            />
          ))}
        </div>
      )}

      {/* 2. COMPACT KPI STRIP */}
      <section aria-label="Ringkasan operasional">
        {loading && !feed ? (
          <StatCardsSkeleton />
        ) : (
          <div
            className={`grid gap-2.5 ${
              userRole === "verifier"
                ? "grid-cols-2 xl:grid-cols-4"
                : "grid-cols-1 sm:grid-cols-3"
            }`}
          >
            <Link
              href="/hazards"
              className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-[#2563EB] bg-white px-3.5 py-2.5 transition hover:border-blue-300"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Kejadian Geologi
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600 tabular-nums">
                  {feed
                    ? `${feed.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2).length} gunung aktif · ${feed.eruptions.length} VEN`
                    : "Data MAGMA"}
                </p>
              </div>
              <span className="ml-2 font-mono text-xl font-bold tabular-nums text-[#101D35]">
                {feed ? mapEvents.length : "-"}
              </span>
            </Link>

            {userRole === "verifier" && (
              <Link
                href="/dispatch"
                className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-orange-600 bg-white px-3.5 py-2.5 transition hover:border-blue-300"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                    Notifikasi Dinas
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-600">
                    Distribusi bantuan aktif
                  </p>
                </div>
                <span className="ml-2 font-mono text-xl font-bold tabular-nums text-[#101D35]">
                  {activeDispatchCount ?? "-"}
                </span>
              </Link>
            )}

            <Link
              href="/geotrust"
              className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-emerald-600 bg-white px-3.5 py-2.5 transition hover:border-blue-300"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Hambatan Verified
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600">
                  Aktif di avoid_polygons
                </p>
              </div>
              <span className="ml-2 font-mono text-xl font-bold tabular-nums text-[#101D35]">
                {verifiedCount ?? "-"}
              </span>
            </Link>

            <Link
              href="/geotrust"
              className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-amber-500 bg-white px-3.5 py-2.5 transition hover:border-blue-300"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Akses Perlu Diperiksa
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600">
                  Laporan Pending / Konfirmasi
                </p>
              </div>
              <span className="ml-2 font-mono text-xl font-bold tabular-nums text-[#101D35]">
                {inspectionCount ?? "-"}
              </span>
            </Link>
          </div>
        )}
      </section>

      {/* 3. EQUAL-HEIGHT MAP + SCROLLABLE CAP / IKHTISAR KEJADIAN TERBARU */}
      <section className="grid gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.95fr)]">
        {/* Map Panel */}
        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="text-sm font-bold text-[#101D35]">{studyArea.name}</h2>
              <span className="font-mono text-[10px] text-slate-500">
                {studyArea.center.lat.toFixed(4)}, {studyArea.center.lng.toFixed(4)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <Link href="/georoute" className="text-[#173B75] hover:underline">
                Hitung Rute
              </Link>
              <Link href="/map" className="text-[#2563EB] hover:underline">
                Peta Penuh ↗
              </Link>
            </div>
          </div>

          <div className="relative h-[340px] overflow-hidden rounded-lg border border-slate-200">
            <GeoChainMap
              center={studyArea.center}
              zoom={studyArea.zoom - 1}
              hazards={mapEvents}
              facilities={osm?.facilities ?? []}
              reports={reports ?? []}
              heightClass="h-full"
              showRouteLegend={false}
            />
            {loading && (
              <div
                role="status"
                aria-label="Memuat peta"
                className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded border border-slate-200 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-medium text-[#101D35] shadow-sm"
              >
                Sinkronisasi lapisan...
              </div>
            )}
          </div>
        </div>

        {/* Clickable CAP & Recent Hazard Events Feed */}
        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2">
            <h2 className="text-sm font-bold text-[#101D35]">
              Ikhtisar Kejadian Terbaru (CAP)
            </h2>
            <Link href="/hazards" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Semua ↗
            </Link>
          </div>

          <div className="flex flex-wrap gap-1 pb-2.5">
            {(
              [
                ["all", "Semua"],
                ["volcano", "Gunung Api"],
                ["seismic", "Gempa/Tsunami"],
                ["landslide", "Longsor"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setHazardFilter(key)}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold transition ${
                  hazardFilter === key
                    ? "bg-[#101D35] text-white"
                    : "bg-[#EEF4FC] text-[#173B75] hover:bg-blue-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="h-[306px] space-y-2 overflow-y-auto pr-1">
            {loading && !feed ? (
              <TableSkeleton rows={4} />
            ) : filteredEvents.length === 0 ? (
              <EmptyState
                title="Tidak ada kejadian pada filter ini"
                description="Pilih filter lain atau muat ulang feed."
              />
            ) : (
              filteredEvents.map((ev) => {
                const cap = classifyCapAlert(ev);
                return (
                  <Link
                    key={`${ev.category}-${ev.id}`}
                    href={`/hazards/${encodeURIComponent(ev.id)}`}
                    aria-label={`Lihat detail kejadian ${ev.title}`}
                    className={`group block cursor-pointer rounded-md border border-slate-200 border-l-4 ${cap.barClass} bg-white px-3 py-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50/40 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
                  >
                    <article>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#101D35] transition-colors group-hover:text-[#2563EB]">
                          {ev.title}
                        </p>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${cap.badgeClass}`}
                        >
                          {cap.severity}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">{ev.region}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span className="truncate">
                          {eventCategoryLabel(ev.category)} ·{" "}
                          <strong className="font-semibold text-[#101D35]">
                            {ev.officialStatus}
                          </strong>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] text-slate-500 group-hover:text-[#2563EB]">
                          {formatWib(ev.publishedAt)}
                          <ArrowRight
                            aria-hidden="true"
                            className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
                          />
                        </span>
                      </div>
                    </article>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 4. ROAD CONDITION REPORTS + ACTIVE AGENCY AID DISPATCH (VERIFIER ONLY) */}
      <section className={`grid gap-3 ${userRole === "verifier" ? "xl:grid-cols-2" : ""}`}>
        {/* Recent Road Condition Reports (GeoTrust) */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <h2 className="text-sm font-bold text-[#101D35]">Laporan Kondisi Jalan Terbaru</h2>
              <p className="text-[11px] text-slate-500">
                Laporan yang belum diverifikasi adalah peringatan, bukan penutupan resmi.
              </p>
            </div>
            <Link
              href="/geotrust"
              className="shrink-0 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Buka GeoTrust ↗
            </Link>
          </div>

          <div className="mt-2.5 space-y-2">
            {loading && reports === null ? (
              <TableSkeleton rows={3} />
            ) : reports === null ? (
              <ErrorState
                title="Laporan belum tersedia"
                description="Layanan laporan tidak dapat dimuat."
                onRetry={handleRefresh}
              />
            ) : recentReports.length === 0 ? (
              <EmptyState title="Belum ada laporan kondisi jalan" />
            ) : (
              recentReports.map((report, index) => (
                <Link
                  key={report.id}
                  href="/geotrust"
                  className={`block rounded-lg border p-3 transition hover:border-blue-300 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                    index === 0 ? "border-blue-200 bg-blue-50/40" : "border-slate-200"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-xs font-bold text-[#101D35]">{report.roadName}</p>
                      {isScenarioReport(report) && <ScenarioDataBadge />}
                    </div>
                    <StatusBadge status={report.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-600">
                    {report.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
                    <span>
                      {report.reportedBy.name} · {report.reportedBy.agency}
                    </span>
                    <span>
                      {ROAD_CATEGORY_LABELS[report.category] ?? report.category} ·{" "}
                      {formatWib(report.reportedAt)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Agency Dispatch Compact List (Verifier Only) */}
        {userRole === "verifier" && (
          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div>
                <h2 className="text-sm font-bold text-[#101D35]">
                  Distribusi Bantuan &amp; Notifikasi Dinas
                </h2>
                <p className="text-[11px] text-slate-500">
                  Pengerahan bantuan aktif yang terhubung ke rute GeoRoute.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
                <Link href="/dispatch" className="text-[#2563EB] hover:underline">
                  Kelola Distribusi ↗
                </Link>
              </div>
            </div>

            <div className="mt-2">
              {loading && dispatches === null ? (
                <TableSkeleton rows={3} />
              ) : dispatches === null ? (
                <EmptyState
                  title="Data distribusi dinas belum tersedia"
                  description="Coba muat ulang untuk memeriksa notifikasi pengerahan dinas."
                />
              ) : activeDispatches.length === 0 ? (
                <EmptyState title="Belum ada notifikasi distribusi aktif" />
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeDispatches.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#101D35]">
                          <span className="mr-1.5 rounded bg-[#EEF4FC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#173B75]">
                            {order.agencyCode.toUpperCase()}
                          </span>
                          {order.affectedArea}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-600">
                          {order.aidPackage} ·{" "}
                          <span className="font-mono text-[10px] text-slate-500">
                            {order.hazardTitle}
                          </span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={order.status} />
                        <Link
                          href={`/georoute?destLat=${order.coordinate.lat}&destLng=${order.coordinate.lng}`}
                          className="rounded border border-slate-300 px-2 py-0.5 text-[10px] font-semibold text-[#101D35] hover:bg-[#EEF4FC]"
                        >
                          Rute ↗
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
