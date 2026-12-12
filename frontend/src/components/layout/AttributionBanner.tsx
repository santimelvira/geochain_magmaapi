"use client";

import { AlertTriangle, Clock, ExternalLink, Info } from "lucide-react";
import { MAGMA_ATTRIBUTION_SOURCE, MAGMA_DISCLAIMER, MAGMA_OFFICIAL_URL } from "@/constants/attribution";
import type { DataAttribution } from "@/types";

interface AttributionBannerProps {
  attribution?: DataAttribution | null;
  compact?: boolean;
}

function formatWib(iso: string | null | undefined): string {
  if (!iso) return "Belum tersedia";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(d) + " WIB";
}

export function AttributionBanner({ attribution, compact = false }: AttributionBannerProps) {
  const isStale = attribution?.isStale ?? false;

  return (
    <div
      className={`rounded-xl border px-4 py-3.5 text-xs shadow-sm ${
        isStale
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-blue-100 bg-white text-slate-700 shadow-blue-900/5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {isStale ? (
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-blue-600 shrink-0" />
          )}
          <span className="font-semibold text-[#101D35]">
            Sumber Resmi: {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE}
          </span>
          <a
            href={attribution?.officialPortalUrl ?? MAGMA_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-700 underline hover:text-blue-900"
          >
            magma.esdm.go.id <ExternalLink className="h-3 w-3" />
          </a>
          {isStale && (
            <span className="rounded bg-amber-200 px-2 py-0.5 font-semibold text-amber-950">
              DATA CACHE KEDALUWARSA — BUKAN DATA TERKINI
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            Diperbarui: <strong>{formatWib(attribution?.fetchedAt)}</strong>
          </span>
          {attribution?.publishedAt && (
            <span>Terbit sumber: {formatWib(attribution.publishedAt)}</span>
          )}
        </div>
      </div>

      {!compact && (
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          {attribution?.disclaimer ?? MAGMA_DISCLAIMER}
        </p>
      )}
    </div>
  );
}
