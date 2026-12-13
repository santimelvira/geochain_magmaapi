"use client";

import { useEffect, useState } from "react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { TableSkeleton } from "@/components/shared/Skeletons";
import { VOLCANO_LEVEL_MAP } from "@/constants/attribution";
import type { DataAttribution, HazardFeedPayload, NormalizedHazardEvent } from "@/types";

type TabKey = "volcanoes" | "eruptions" | "earthquakes" | "groundMovements";

function getAccentBar(item: NormalizedHazardEvent): string {
  if (item.category === "tsunami" || item.metadata.hasTsunamiPotential) return "border-l-red-600";
  if (item.category === "volcano") {
    const lvl = item.officialLevel ?? 1;
    if (lvl >= 4) return "border-l-red-600";
    if (lvl === 3) return "border-l-orange-600";
    if (lvl === 2) return "border-l-amber-500";
  }
  if (item.category === "eruption") return "border-l-orange-600";
  if (item.category === "ground_movement" && item.metadata.landslideLevel === "tinggi") {
    return "border-l-orange-600";
  }
  return "border-l-[#2563EB]";
}

export default function HazardsPage() {
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [tab, setTab] = useState<TabKey>("volcanoes");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/magma", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json.success) {
          throw new Error(json.error || "Gagal memuat data kebencanaan.");
        }
        setFeed(json.data);
        setAttribution(json.attribution);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof Error ? error.message : "Gagal memuat data kebencanaan.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reloadKey]);

  const rows: NormalizedHazardEvent[] = (() => {
    if (!feed) return [];
    const list =
      tab === "volcanoes"
        ? feed.volcanoes.slice().sort((a, b) => (b.officialLevel ?? 0) - (a.officialLevel ?? 0))
        : feed[tab];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.officialStatus.toLowerCase().includes(q)
    );
  })();

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="OASIS CAP · MAGMA Open API v2"
        title="Hazard Monitor — Data Resmi MAGMA Indonesia"
        description="Menampilkan status, tingkat aktivitas, dan rekomendasi resmi PVMBG apa adanya tanpa perubahan atau prakiraan ulang."
        action={
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((k) => k + 1);
            }}
            disabled={loading}
            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#101D35] shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950"
        >
          Sebagian data MAGMA gagal dimuat ({feed.failedFeeds.join(", ")}).
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["volcanoes", `Gunung Api (${feed?.volcanoes.length ?? 0})`],
              ["eruptions", `Letusan VEN (${feed?.eruptions.length ?? 0})`],
              ["earthquakes", `Gempa & Tsunami (${feed?.earthquakes.length ?? 0})`],
              ["groundMovements", `Gerakan Tanah (${feed?.groundMovements.length ?? 0})`],
            ] as [TabKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                tab === key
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
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama, wilayah, atau status..."
          className="h-8 w-full rounded-md border border-slate-300 bg-white px-3 text-xs text-[#101D35] focus:border-[#2563EB] focus:outline-none sm:w-64"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : loadError ? (
        <ErrorState
          title="Data kebencanaan tidak tersedia"
          description={loadError}
          onRetry={() => {
            setLoading(true);
            setLoadError(null);
            setReloadKey((key) => key + 1);
          }}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={query ? "Tidak ada kejadian yang cocok" : "Tidak ada kejadian pada kategori ini"}
          description="Ubah kata pencarian atau pilih kategori lain."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((item) => {
            const levelStyle = item.officialLevel
              ? VOLCANO_LEVEL_MAP[item.officialLevel]?.badgeClass
              : "bg-[#EEF4FC] text-[#173B75] border-blue-200";
            return (
              <article
                key={item.id}
                className={`rounded-lg border border-slate-200 border-l-4 ${getAccentBar(item)} bg-white p-3.5`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-[#101D35]">{item.title}</h2>
                    <p className="text-xs text-slate-500">{item.region}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold ${levelStyle}`}
                  >
                    {item.officialStatus}
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-700">{item.summary}</p>

                {item.officialRecommendation && (
                  <div className="mt-2 rounded bg-[#F8FAFD] px-2.5 py-2 text-[11px] text-slate-700">
                    <strong className="text-[#101D35]">Rekomendasi PVMBG:</strong>{" "}
                    {item.officialRecommendation.slice(0, 260)}
                    {item.officialRecommendation.length > 260 ? "..." : ""}
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 font-mono text-[10px] text-slate-500">
                  <span>
                    {item.coordinate.lat}, {item.coordinate.lng}
                  </span>
                  <span>{item.publishedAt || "-"}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
