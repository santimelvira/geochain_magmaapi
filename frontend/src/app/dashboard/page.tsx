"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { MapSkeleton, Skeleton, StatCardsSkeleton, TableSkeleton } from "@/components/shared/Skeletons";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  MAGMA_ATTRIBUTION_SOURCE,
  MAGMA_OFFICIAL_URL,
  STUDY_AREA_PRESETS,
} from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import type {
  AidDispatchOrder,
  DataAttribution,
  HazardFeedPayload,
  NormalizedHazardEvent,
  OsmFacilitiesPayload,
  PublicFacility,
  RoadConditionReport,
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
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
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

function facilityCount(
  facilities: PublicFacility[] | undefined,
  category: PublicFacility["category"]
): string {
  return facilities
    ? String(facilities.filter((facility) => facility.category === category).length)
    : "-";
}

export default function DashboardPage() {
  const [studyAreaId, setStudyAreaId] = useState<string>(STUDY_AREA_PRESETS[0].id);
  const [hazardFilter, setHazardFilter] = useState<HazardFilter>("all");
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[] | null>(null);
  const [dispatches, setDispatches] = useState<AidDispatchOrder[] | null>(null);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceErrors, setSourceErrors] = useState<SourceError[]>([]);

  const studyArea = useMemo(
    () => STUDY_AREA_PRESETS.find((preset) => preset.id === studyAreaId) ?? STUDY_AREA_PRESETS[0],
    [studyAreaId]
  );

  const loadAll = useCallback(async (areaId: string, signal?: AbortSignal) => {
    setLoading(true);
    setSourceErrors([]);
    const [magmaResult, reportsResult, osmResult, dispatchResult] = await Promise.allSettled([
      fetchApiEnvelope<HazardFeedPayload>("/api/magma", signal),
      fetchApiEnvelope<RoadConditionReport[]>("/api/reports", signal),
      fetchApiEnvelope<OsmFacilitiesPayload>(
        `/api/osm?studyAreaId=${encodeURIComponent(areaId)}`,
        signal
      ),
      fetchApiEnvelope<{ orders: AidDispatchOrder[] }>("/api/dispatches", signal),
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

    if (dispatchResult.status === "fulfilled") {
      setDispatches(dispatchResult.value.data.orders);
    }

    setSourceErrors(errors);
    setLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadAll(studyAreaId, controller.signal);
    return () => controller.abort();
  }, [loadAll, studyAreaId]);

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

  const activeDispatchCount =
    dispatches?.filter((d) => d.status !== "Delivered" && d.status !== "Cancelled").length ?? null;
  const verifiedCount = reports?.filter((r) => r.status === "Verified").length ?? null;

  const highProximityCount =
    osm?.facilities.filter((f) => f.exposureLevel === "high_proximity").length ?? null;
  const watchProximityCount =
    osm?.facilities.filter((f) => f.exposureLevel === "watch").length ?? null;

  return (
    <div className="space-y-3">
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
              onChange={(e) => setStudyAreaId(e.target.value)}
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
              onClick={() => void loadAll(studyAreaId)}
              disabled={loading}
              className="inline-flex h-8 items-center justify-center rounded-md bg-white px-3 text-xs font-semibold text-[#101D35] transition hover:bg-blue-50 disabled:opacity-60"
            >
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

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
        >
          Sebagian feed MAGMA gagal dimuat ({feed.failedFeeds.join(", ")}).
        </div>
      )}

      {sourceErrors.length > 0 && (
        <div className="space-y-2">
          {sourceErrors.map((err) => (
            <ErrorState
              key={err.source}
              title={`Data ${err.source} tidak tersedia`}
              description={err.message}
              onRetry={() => void loadAll(studyAreaId)}
            />
          ))}
        </div>
      )}

      {/* 2. COMPACT KPI STRIP */}
      <section aria-label="Ringkasan operasional">
        {loading && !feed ? (
          <StatCardsSkeleton />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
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
              href="/infrastructure"
              className="flex items-center justify-between rounded-lg border border-slate-200 border-l-4 border-l-[#101D35] bg-white px-3.5 py-2.5 transition hover:border-blue-300"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase text-slate-500">
                  Fasilitas Area Studi
                </p>
                <p className="mt-0.5 truncate text-[11px] text-slate-600 tabular-nums">
                  {osm
                    ? `${highProximityCount ?? 0} tinggi · ${watchProximityCount ?? 0} waspada`
                    : "Data OSM"}
                </p>
              </div>
              <span className="ml-2 font-mono text-xl font-bold tabular-nums text-[#101D35]">
                {osm ? osm.facilities.length : "-"}
              </span>
            </Link>
          </div>
        )}
      </section>

      {/* 3. EQUAL-HEIGHT MAP + SCROLLABLE CAP FEED (ZERO DEAD SPACE) */}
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

        {/* Fixed-Height Scrollable CAP Alert Feed */}
        <div className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 pb-2">
            <h2 className="text-sm font-bold text-[#101D35]">Peringatan Geologi (CAP)</h2>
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
                  <article
                    key={`${ev.category}-${ev.id}`}
                    className={`rounded-md border border-slate-200 border-l-4 ${cap.barClass} bg-white px-2.5 py-2`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-[#101D35]">{ev.title}</p>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${cap.badgeClass}`}
                      >
                        {cap.severity}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span className="truncate">
                        {eventCategoryLabel(ev.category)} · {ev.officialStatus}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-500">
                        {formatWib(ev.publishedAt)}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 4. ACTIVE AGENCY AID DISPATCH + INFRASTRUCTURE ROW */}
      <section className="grid gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.95fr)]">
        {/* Agency Dispatch Compact List */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <h2 className="text-sm font-bold text-[#101D35]">
              Distribusi Bantuan &amp; Notifikasi Dinas
            </h2>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <Link href="/geotrust" className="text-[#173B75] hover:underline">
                Cek Jalan (GeoTrust)
              </Link>
              <Link href="/dispatch" className="text-[#2563EB] hover:underline">
                Kelola Distribusi ↗
              </Link>
            </div>
          </div>

          <div className="mt-1">
            {loading && dispatches === null ? (
              <TableSkeleton rows={3} />
            ) : activeDispatches.length === 0 ? (
              <EmptyState title="Belum ada notifikasi distribusi aktif" />
            ) : (
              <div className="divide-y divide-slate-100">
                {activeDispatches.map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#101D35]">
                        <span className="mr-1.5 rounded bg-[#EEF4FC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#173B75]">
                          {order.agencyCode.toUpperCase()}
                        </span>
                        {order.affectedArea}
                      </p>
                      <p className="truncate text-[11px] text-slate-600">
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

        {/* Compact Infrastructure Exposure */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <h2 className="text-sm font-bold text-[#101D35]">Infrastruktur · {studyArea.name}</h2>
            <Link
              href="/infrastructure"
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Rincian ↗
            </Link>
          </div>

          {loading && !osm ? (
            <div className="mt-3 grid grid-cols-4 gap-2" aria-busy="true">
              {Array.from({ length: 4 }, (_, idx) => (
                <Skeleton key={idx} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : !osm ? (
            <div className="mt-3">
              <EmptyState title="Data fasilitas belum tersedia" />
            </div>
          ) : (
            <>
              <div className="mt-3 grid grid-cols-4 gap-2">
                <FacilityMetric label="RS" value={facilityCount(osm.facilities, "hospital")} />
                <FacilityMetric label="Klinik" value={facilityCount(osm.facilities, "clinic")} />
                <FacilityMetric label="Shelter" value={facilityCount(osm.facilities, "shelter")} />
                <FacilityMetric
                  label="Damkar"
                  value={facilityCount(osm.facilities, "fire_station")}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-[#F8FAFD] px-3 py-2 font-mono text-[11px]">
                <span className="text-slate-600">
                  Proksimitas Tinggi:{" "}
                  <strong className="text-red-700">{highProximityCount ?? 0}</strong>
                </span>
                <span className="text-slate-600">
                  Waspada: <strong className="text-amber-700">{watchProximityCount ?? 0}</strong>
                </span>
                <span className="text-slate-600">
                  Total: <strong className="text-[#101D35]">{osm.facilities.length}</strong>
                </span>
              </div>

              <p className="mt-2 text-[10px] text-slate-500">
                Sumber: {osm.source}
                {osm.isFallback ? " (fallback area studi)" : ""} · Bukan pengganti arahan resmi
                PVMBG/BPBD.
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

function FacilityMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-[#F8FAFD] px-2.5 py-2 text-center">
      <p className="text-[10px] font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#101D35]">{value}</p>
    </div>
  );
}
