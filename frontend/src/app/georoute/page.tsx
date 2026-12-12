"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { PageHeader } from "@/components/shared/PageHeader";
import { GeoRouteSkeleton, MapSkeleton, RouteResultsSkeleton } from "@/components/shared/Skeletons";
import { STUDY_AREA_PRESETS } from "@/constants/attribution";
import type {
  Coordinate,
  DataAttribution,
  EmergencyMissionType,
  HazardFeedPayload,
  RoadConditionReport,
  RouteCandidate,
  RoutePlanResponse,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => <MapSkeleton className="h-[440px]" label="Memuat peta GeoRoute" />,
});

function getRouteCardTheme(status: RouteCandidate["routeStatus"]) {
  if (status === "recommended_fastest") {
    return {
      cardClass: "border border-emerald-400 border-l-4 border-l-emerald-600 bg-emerald-50/30",
      badgeClass: "bg-emerald-700 text-white",
      badgeText: "RUTE TERCEPAT · DIREKOMENDASIKAN",
      lineSampleClass: "h-1.5 w-7 rounded bg-emerald-600",
      metricClass: "text-emerald-900",
    };
  }
  if (status === "affected_damaged") {
    return {
      cardClass: "border border-red-300 border-l-4 border-l-red-600 bg-red-50/40",
      badgeClass: "bg-red-700 text-white",
      badgeText: "JALUR RUSAK / TERBLOKIR · HINDARI",
      lineSampleClass: "w-7 border-t-[3px] border-dotted border-red-600",
      metricClass: "text-red-900 line-through decoration-red-400",
    };
  }
  return {
    cardClass: "border border-blue-200 border-l-4 border-l-[#2563EB] bg-white",
    badgeClass: "bg-[#2563EB] text-white",
    badgeText: "RUTE ALTERNATIF CADANGAN",
    lineSampleClass: "w-7 border-t-[3px] border-dashed border-[#2563EB]",
    metricClass: "text-[#173B75]",
  };
}

function GeoRouteContent() {
  const searchParams = useSearchParams();
  const initialPreset = searchParams.get("preset") || STUDY_AREA_PRESETS[0].id;
  const [presetId, setPresetId] = useState(initialPreset);
  const preset = STUDY_AREA_PRESETS.find((p) => p.id === presetId) ?? STUDY_AREA_PRESETS[0];

  const qDestLat = searchParams.get("destLat");
  const qDestLng = searchParams.get("destLng");

  const [originLat, setOriginLat] = useState(preset.defaultOrigin.coordinate.lat);
  const [originLng, setOriginLng] = useState(preset.defaultOrigin.coordinate.lng);
  const [destLat, setDestLat] = useState(
    qDestLat && Number.isFinite(Number(qDestLat))
      ? Number(qDestLat)
      : preset.defaultDestination.coordinate.lat
  );
  const [destLng, setDestLng] = useState(
    qDestLng && Number.isFinite(Number(qDestLng))
      ? Number(qDestLng)
      : preset.defaultDestination.coordinate.lng
  );
  const [missionType, setMissionType] = useState<EmergencyMissionType>("evacuation");
  const [avoidVerified, setAvoidVerified] = useState(true);
  const [pickMode, setPickMode] = useState<"origin" | "destination" | null>(null);

  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[]>([]);
  const [plan, setPlan] = useState<RoutePlanResponse | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calculateRoute = useCallback(
    async (
      oLat: number,
      oLng: number,
      dLat: number,
      dLng: number,
      mission: EmergencyMissionType,
      avoid: boolean
    ) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/routing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: { lat: Number(oLat), lng: Number(oLng) },
            destination: { lat: Number(dLat), lng: Number(dLng) },
            missionType: mission,
            avoidVerifiedClosures: avoid,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setPlan(null);
          setError(json.error || "Gagal menghitung rute.");
        } else {
          setPlan(json.data);
          if (json.attribution) setAttribution(json.attribution);
        }
      } catch {
        setPlan(null);
        setError("Gagal menghubungi layanan routing GEOCHAIN.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const oLat = preset.defaultOrigin.coordinate.lat;
    const oLng = preset.defaultOrigin.coordinate.lng;
    const hasQueryDest =
      presetId === initialPreset &&
      qDestLat !== null &&
      qDestLng !== null &&
      Number.isFinite(Number(qDestLat)) &&
      Number.isFinite(Number(qDestLng));
    const dLat = hasQueryDest ? Number(qDestLat) : preset.defaultDestination.coordinate.lat;
    const dLng = hasQueryDest ? Number(qDestLng) : preset.defaultDestination.coordinate.lng;
    setOriginLat(oLat);
    setOriginLng(oLng);
    setDestLat(dLat);
    setDestLng(dLng);
    void calculateRoute(oLat, oLng, dLat, dLng, missionType, avoidVerified);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId]);

  useEffect(() => {
    Promise.all([
      fetch("/api/magma", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/reports", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([m, rep]) => {
      if (m.success) {
        setFeed(m.data);
        setAttribution(m.attribution);
      }
      if (rep.success) setReports(rep.data);
    });
  }, []);

  function handlePlanRoute(e: React.FormEvent) {
    e.preventDefault();
    void calculateRoute(originLat, originLng, destLat, destLng, missionType, avoidVerified);
  }

  function handleMapClick(coord: Coordinate) {
    if (pickMode === "origin") {
      setOriginLat(coord.lat);
      setOriginLng(coord.lng);
      setPickMode(null);
    } else if (pickMode === "destination") {
      setDestLat(coord.lat);
      setDestLng(coord.lng);
      setPickMode(null);
    }
  }

  const hazards = [
    ...(feed?.volcanoes ?? []),
    ...(feed?.eruptions ?? []),
    ...(feed?.earthquakes ?? []),
    ...(feed?.groundMovements ?? []),
  ];

  return (
    <div className="space-y-3">
      <PageHeader
        eyebrow="GeoRoute · Emergency Routing"
        title="Perencanaan Rute Evakuasi & Distribusi Bantuan"
        description="Membedakan rute tercepat bebas hambatan (hijau utuh) dan jalur terdampak laporan Verified (merah titik-titik)."
        action={
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-white/20 bg-[#173B75] px-3 py-1.5 text-[11px] text-white">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="inline-block h-1.5 w-4 rounded bg-emerald-400" />
              Tercepat
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-dashed border-blue-200" />
              Alternatif
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="inline-block w-4 border-t-2 border-dotted border-red-400" />
              Rusak
            </span>
          </div>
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

      <div className="grid gap-3 lg:grid-cols-12">
        <form
          onSubmit={handlePlanRoute}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4"
        >
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Koridor Area Studi
            </label>
            <select
              value={presetId}
              onChange={(e) => setPresetId(e.target.value)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#101D35]"
            >
              {STUDY_AREA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500">
              {preset.defaultOrigin.name} → {preset.defaultDestination.name}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Jenis Misi Armada
            </label>
            <select
              value={missionType}
              onChange={(e) => setMissionType(e.target.value as EmergencyMissionType)}
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#101D35]"
            >
              <option value="evacuation">Evakuasi Warga ke Titik Aman / RS</option>
              <option value="logistics_delivery">Distribusi Bahan Bantuan &amp; Logistik</option>
              <option value="medical_ambulance">Akses Ambulans &amp; Medis Darurat</option>
            </select>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFD] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#101D35]">Titik A (Asal)</span>
              <button
                type="button"
                onClick={() => setPickMode(pickMode === "origin" ? null : "origin")}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                  pickMode === "origin"
                    ? "bg-[#2563EB] text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {pickMode === "origin" ? "Klik di Peta..." : "Pilih di Peta"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                value={originLat}
                onChange={(e) => setOriginLat(Number(e.target.value))}
                className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono text-xs"
                aria-label="Origin Latitude"
              />
              <input
                type="number"
                step="0.0001"
                value={originLng}
                onChange={(e) => setOriginLng(Number(e.target.value))}
                className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono text-xs"
                aria-label="Origin Longitude"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 bg-[#F8FAFD] p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#101D35]">Titik B (Tujuan)</span>
              <button
                type="button"
                onClick={() => setPickMode(pickMode === "destination" ? null : "destination")}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                  pickMode === "destination"
                    ? "bg-[#2563EB] text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {pickMode === "destination" ? "Klik di Peta..." : "Pilih di Peta"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                value={destLat}
                onChange={(e) => setDestLat(Number(e.target.value))}
                className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono text-xs"
                aria-label="Destination Latitude"
              />
              <input
                type="number"
                step="0.0001"
                value={destLng}
                onChange={(e) => setDestLng(Number(e.target.value))}
                className="h-8 w-full rounded border border-slate-300 bg-white px-2 font-mono text-xs"
                aria-label="Destination Longitude"
              />
            </div>
          </div>

          <label className="flex items-start gap-2 rounded-lg border border-slate-200 bg-[#F8FAFD] p-2.5 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={avoidVerified}
              onChange={(e) => setAvoidVerified(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Hindari otomatis penutupan berstatus <strong>Verified</strong> (laporan{" "}
              <em>Pending</em> tetap dicatat sebagai peringatan).
            </span>
          </label>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[#2563EB] text-xs font-semibold text-white transition hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {loading ? "Menghitung Rute..." : "Analisis & Bandingkan Rute"}
          </button>
        </form>

        <div className="space-y-2 lg:col-span-8">
          {pickMode && (
            <div className="rounded-lg border border-blue-300 bg-[#EEF4FC] px-3 py-1.5 text-xs font-medium text-[#173B75]">
              Klik titik pada peta untuk menetapkan{" "}
              <strong>{pickMode === "origin" ? "Titik A (Asal)" : "Titik B (Tujuan)"}</strong>.
            </div>
          )}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <GeoChainMap
              center={{ lat: (originLat + destLat) / 2, lng: (originLng + destLng) / 2 }}
              zoom={11}
              hazards={hazards}
              reports={reports}
              routes={plan?.routes ?? []}
              selectedOrigin={{ lat: originLat, lng: originLng }}
              selectedDestination={{ lat: destLat, lng: destLng }}
              onMapClick={handleMapClick}
              heightClass="h-[440px]"
              showRouteLegend
            />
          </div>
        </div>
      </div>

      {loading && !plan && <RouteResultsSkeleton />}
      {plan && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#101D35]">
              Hasil Perbandingan Rute ({plan.routes.length} Koridor)
            </h2>
            <span className="font-mono text-[11px] text-slate-600">
              Verified dievaluasi: <strong>{plan.verifiedClosuresConsidered}</strong> · Pending
              dicatat: <strong>{plan.unverifiedReportsNoted}</strong>
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {plan.routes.map((rt) => {
              const theme = getRouteCardTheme(rt.routeStatus);
              return (
                <div key={rt.id} className={`rounded-xl p-4 ${theme.cardClass}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide ${theme.badgeClass}`}
                    >
                      {theme.badgeText}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`inline-block ${theme.lineSampleClass}`} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                        {rt.provider}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-2.5 text-sm font-bold text-[#101D35]">{rt.label}</h3>

                  <div
                    className={`mt-1 flex gap-4 font-mono text-xs font-bold tabular-nums ${theme.metricClass}`}
                  >
                    <span>Jarak: {rt.distanceKm} km</span>
                    <span>Estimasi: ~{rt.durationMin} menit</span>
                  </div>

                  <p className="mt-1.5 text-xs leading-5 text-slate-700">{rt.advisorySummary}</p>

                  {rt.warnings.length > 0 ? (
                    <div className="mt-2.5 space-y-1.5">
                      {rt.warnings.map((w, idx) => (
                        <div
                          key={`${w.refId}-${idx}`}
                          className={`rounded-md px-3 py-2 text-[11px] ${
                            w.severity === "critical"
                              ? "border border-red-200 bg-red-100/70 text-red-950"
                              : "border border-amber-200 bg-amber-50 text-amber-950"
                          }`}
                        >
                          <div className="font-bold">{w.title}</div>
                          <div className="mt-0.5">{w.explanation}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2.5 rounded-md border border-emerald-200 bg-emerald-100/60 px-3 py-2 text-[11px] font-medium text-emerald-900">
                      Bebas dari perpotongan penutupan jalan Verified saat kalkulasi.
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-600">
            <strong className="text-[#101D35]">Batasan Operasional:</strong>{" "}
            {plan.limitations.join(" · ")}
          </div>
        </div>
      )}
    </div>
  );
}

export default function GeoRoutePage() {
  return (
    <Suspense fallback={<GeoRouteSkeleton />}>
      <GeoRouteContent />
    </Suspense>
  );
}
