"use client";

import { useEffect, useState } from "react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { TableSkeleton } from "@/components/shared/Skeletons";
import { VOLCANO_LEVEL_MAP } from "@/constants/attribution";
import type { DataAttribution, HazardFeedPayload, NormalizedHazardEvent } from "@/types";

type TabKey = "volcanoes" | "eruptions" | "earthquakes" | "groundMovements";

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
    setLoading(true);
    setLoadError(null);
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
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Hazard Monitor — Data Resmi MAGMA Indonesia
        </h1>
        <p className="text-xs text-slate-600">
          Menampilkan status, tingkat aktivitas, dan rekomendasi resmi PVMBG apa adanya tanpa
          perubahan atau prakiraan ulang.
        </p>
      </div>

      <AttributionBanner attribution={attribution} />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
        >
          Sebagian data MAGMA gagal dimuat. Daftar kejadian mungkin tidak lengkap.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["volcanoes", `Gunung Api (${feed?.volcanoes.length ?? 0})`],
              ["eruptions", `Letusan VEN (${feed?.eruptions.length ?? 0})`],
              ["earthquakes", `Gempa Bumi (${feed?.earthquakes.length ?? 0})`],
              ["groundMovements", `Gerakan Tanah (${feed?.groundMovements.length ?? 0})`],
            ] as [TabKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === key
                  ? "bg-slate-900 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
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
          placeholder="Cari nama gunung / wilayah / status..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:w-64"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : loadError ? (
        <ErrorState
          title="Data kebencanaan tidak tersedia"
          description={loadError}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title={query ? "Tidak ada kejadian yang cocok" : "Tidak ada kejadian untuk ditampilkan"}
          description={query ? "Ubah kata pencarian atau pilih kategori lain." : "Feed MAGMA yang diterima tidak berisi kejadian pada kategori ini."}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {rows.map((item) => {
            const levelStyle = item.officialLevel
              ? VOLCANO_LEVEL_MAP[item.officialLevel]?.badgeClass
              : "bg-slate-100 text-slate-800 border-slate-200";
            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">{item.title}</h2>
                    <p className="text-xs text-slate-500">{item.region}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold ${levelStyle}`}
                  >
                    {item.officialStatus}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-700">{item.summary}</p>

                {item.officialRecommendation && (
                  <div className="mt-2.5 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-600">
                    <strong className="text-slate-800">Rekomendasi Resmi PVMBG:</strong>{" "}
                    {item.officialRecommendation.slice(0, 320)}
                    {item.officialRecommendation.length > 320 ? "..." : ""}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  <span>
                    Koordinat: {item.coordinate.lat}, {item.coordinate.lng}
                  </span>
                  <span>Waktu: {item.publishedAt || "-"}</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
