"use client";

import { MAGMA_ATTRIBUTION_SOURCE, MAGMA_DISCLAIMER, MAGMA_OFFICIAL_URL } from "@/constants/attribution";
import type { DataAttribution } from "@/types";

interface AttributionBannerProps {
  attribution?: DataAttribution | null;
  compact?: boolean;
}

function formatWib(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(d) + " WIB"
  );
}

export function AttributionBanner({ attribution, compact = false }: AttributionBannerProps) {
  const isStale = attribution?.isStale ?? false;

  return (
    <div
      className={`rounded-lg border px-3.5 py-2 text-[11px] ${
        isStale
          ? "border-amber-300 bg-amber-50 text-amber-950"
          : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#101D35]">
            Sumber: {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE}
          </span>
          <a
            href={attribution?.officialPortalUrl ?? MAGMA_OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#2563EB] hover:underline"
          >
            magma.esdm.go.id ↗
          </a>
          {isStale && (
            <span className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-950">
              DATA CACHE KEDALUWARSA
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-500">
          <span>Diperbarui: {formatWib(attribution?.fetchedAt)}</span>
          {attribution?.publishedAt && (
            <span>Terbit: {formatWib(attribution.publishedAt)}</span>
          )}
        </div>
      </div>

      {!compact && (
        <p className="mt-1 text-[11px] text-slate-500">
          {attribution?.disclaimer ?? MAGMA_DISCLAIMER}
        </p>
      )}
    </div>
  );
}
