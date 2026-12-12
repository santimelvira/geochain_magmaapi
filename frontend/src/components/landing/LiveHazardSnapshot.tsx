"use client";

import { useEffect, useState } from "react";
import type { DataAttribution, HazardFeedPayload, RoadConditionReport } from "@/types";

interface MagmaApiEnvelope {
  success: boolean;
  data: HazardFeedPayload | null;
  attribution?: DataAttribution;
  error?: string;
}

interface ReportsApiEnvelope {
  success: boolean;
  data: RoadConditionReport[] | null;
}

function formatWib(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d)} WIB`;
}

export function LiveHazardSnapshot() {
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [verifiedReports, setVerifiedReports] = useState<number | null>(null);
  const [pendingReports, setPendingReports] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSnapshot() {
      setLoading(true);
      setError(null);
      try {
        const [magmaRes, reportsRes] = await Promise.allSettled([
          fetch("/api/magma", { cache: "no-store" }).then((r) => r.json() as Promise<MagmaApiEnvelope>),
          fetch("/api/reports", { cache: "no-store" }).then((r) => r.json() as Promise<ReportsApiEnvelope>),
        ]);

        if (!active) return;

        if (magmaRes.status === "fulfilled" && magmaRes.value.success && magmaRes.value.data) {
          setFeed(magmaRes.value.data);
          setAttribution(magmaRes.value.attribution ?? null);
        } else {
          setError("Feed MAGMA belum tersambung dari server.");
        }

        if (reportsRes.status === "fulfilled" && reportsRes.value.success && Array.isArray(reportsRes.value.data)) {
          const rows = reportsRes.value.data;
          setVerifiedReports(rows.filter((r) => r.status === "Verified").length);
          setPendingReports(
            rows.filter((r) => r.status === "Pending" || r.status === "Needs Confirmation").length
          );
        }
      } catch {
        if (active) {
          setError("Server backend belum aktif untuk telemetri langsung.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSnapshot();
    return () => {
      active = false;
    };
  }, []);

  const elevatedVolcanoes =
    feed?.volcanoes.filter((v) => (v.officialLevel ?? 1) >= 2).length ?? 0;
  const tsunamiCount =
    feed?.earthquakes.filter((e) => e.category === "tsunami" || e.metadata.hasTsunamiPotential)
      .length ?? 0;
  const totalEvents = feed
    ? feed.volcanoes.length +
      feed.eruptions.length +
      feed.earthquakes.length +
      feed.groundMovements.length
    : null;

  const rows = feed
    ? [
        {
          label: "Gunung Api Dipantau",
          sub: `${elevatedVolcanoes} status Level II-IV`,
          value: String(feed.volcanoes.length),
        },
        {
          label: "Laporan Letusan (VEN)",
          sub: feed.eruptions[0]?.title ?? "Halaman terbaru PVMBG",
          value: String(feed.eruptions.length),
        },
        {
          label: "Gempa Bumi & Tsunami",
          sub:
            tsunamiCount > 0
              ? `${tsunamiCount} berpotensi tsunami`
              : "0 potensi tsunami aktif",
          value: String(feed.earthquakes.length),
        },
        {
          label: "Gerakan Tanah (Longsor)",
          sub: feed.groundMovements[0]?.region ?? "Tanggapan resmi PVMBG",
          value: String(feed.groundMovements.length),
        },
      ]
    : [];

  return (
    <aside
      aria-label="Ringkasan feed operasional MAGMA Indonesia"
      className="overflow-hidden rounded-2xl border border-white/15 bg-white text-[#101D35] shadow-[0_20px_50px_rgba(6,14,32,0.35)]"
    >
      {/* Topographic header panel in matching brand blue */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#173B75] via-[#1E4E9C] to-[#2563EB] px-6 py-5 text-white">
        <svg
          aria-hidden="true"
          viewBox="0 0 420 150"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          preserveAspectRatio="none"
        >
          <path d="M220 -10 C255 30, 325 32, 430 15" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M180 -10 C230 50, 320 58, 430 42" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M140 -10 C205 72, 315 86, 430 74" stroke="#FFFFFF" strokeWidth="1.2" />
          <path d="M105 -10 C180 96, 310 116, 430 108" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>

        <div className="relative flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-100">
            <span
              className={`h-2 w-2 rounded-full ${
                loading
                  ? "bg-blue-200"
                  : error
                    ? "bg-slate-300"
                    : attribution?.isStale
                      ? "bg-amber-300"
                      : "bg-emerald-300"
              }`}
              aria-hidden="true"
            />
            <span>
              {loading
                ? "Menghubungkan feed..."
                : error
                  ? "Menunggu server"
                  : attribution?.isStale
                    ? "Cache terakhir"
                    : "Ringkasan langsung"}
            </span>
          </div>

          <span className="rounded-md bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white">
            5 Area Studi · PVMBG
          </span>
        </div>

        <div className="relative mt-4">
          {loading ? (
            <div className="geochain-skeleton geochain-skeleton--dark h-8 w-44 rounded-md" />
          ) : (
            <p className="text-2xl font-bold tracking-tight text-white tabular-nums">
              {totalEvents !== null ? `${totalEvents} data kebencanaan` : "Feed MAGMA API v2"}
            </p>
          )}
          <p className="mt-1 text-xs text-blue-100">
            Data multi-bahaya geologi dan status akses jalan.
          </p>
        </div>
      </div>

      {/* Crisp tabular rows */}
      <div className="px-6 py-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span>Lapisan Data</span>
          <span>Tercatat</span>
        </div>

        {loading ? (
          <div className="divide-y divide-slate-100" aria-busy="true">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center justify-between py-3.5">
                <div className="space-y-1.5">
                  <div className="geochain-skeleton h-3.5 w-36 rounded" />
                  <div className="geochain-skeleton h-3 w-48 rounded" />
                </div>
                <div className="geochain-skeleton h-4 w-8 rounded" />
              </div>
            ))}
          </div>
        ) : error || !feed ? (
          <div className="py-6 text-xs leading-5 text-slate-600">
            <p className="font-semibold text-[#101D35]">Telemetri langsung belum tersedia.</p>
            <p className="mt-1">{error}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200/70">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-4 py-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#2563EB]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101D35]">{row.label}</p>
                    <p className="truncate text-xs text-slate-600">{row.sub}</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#101D35]">
                  {row.value}
                </span>
              </li>
            ))}

            {verifiedReports !== null && (
              <li className="flex items-center justify-between gap-4 py-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#101D35]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101D35]">Hambatan Jalan GeoTrust</p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {pendingReports ?? 0} menunggu verifikasi Pusdalops
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-md bg-[#EEF4FC] px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#173B75]">
                  {verifiedReports} Verified
                </span>
              </li>
            )}
          </ul>
        )}
      </div>

      {/* Footer bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#EEF4FC] px-6 py-3 text-[11px] text-slate-700">
        <span className="font-mono">Pembaruan: {formatWib(attribution?.fetchedAt)}</span>
        <a
          href="https://magma.esdm.go.id/"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#173B75] hover:underline"
        >
          MAGMA Indonesia, PVMBG ↗
        </a>
      </div>
    </aside>
  );
}
