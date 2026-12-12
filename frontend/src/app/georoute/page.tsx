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
  loading: () => <MapSkeleton className="h-[430px]" label="Memuat peta GeoRoute" />,
});

function getRouteCardTheme(status: RouteCandidate["routeStatus"]) {
  if (status === "recommended_fastest") {
    return {
      cardClass: "border border-emerald-400 border-l-4 border-l-emerald-600 bg-emerald-50/25",
      badgeClass: "bg-emerald-700 text-white",
      badgeText: "DIREKOMENDASIKAN",
      lineSampleClass: "h-1.5 w-6 rounded bg-emerald-600",
      metricClass: "text-emerald-900",
    };
  }
  if (status === "affected_damaged") {
    return {
      cardClass: "border border-red-300 border-l-4 border-l-red-600 bg-red-50/40",
      badgeClass: "bg-red-700 text-white",
      badgeText: "TERDAMPAK KERUSAKAN",
      lineSampleClass: "w-6 border-t-[3px] border-dotted border-red-600",
      metricClass: "text-red-900 line-through decoration-red-400",
    };
  }
  return {
    cardClass: "border border-blue-200 border-l-4 border-l-[#2563EB] bg-white",
    badgeClass: "bg-[#2563EB] text-white",
    badgeText: "ALTERNATIF",
    lineSampleClass: "w-6 border-t-[3px] border-dashed border-[#2563EB]",
    metricClass: "text-[#173B75]",
  };
}

function getImpactBadge(level: RouteCandidate["impactLevel"]) {
  if (level === "tinggi") return "border-red-300 bg-red-50 text-red-900";
  if (level === "sedang") return "border-amber-300 bg-amber-50 text-amber-900";
  return "border-emerald-300 bg-emerald-50 text-emerald-900";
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
  const [missionType, setMissionType] = useState<EmergencyMissionType>("logistics_delivery");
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
        eyebrow="GeoRoute · Multi-Alternatif + Analisis Elevasi DEM"
        title="Perbandingan Rute Distribusi Bantuan & Evakuasi"
        description="Membandingkan hingga 3 rute sekaligus berdasarkan waktu tempuh, warning otomatis bahaya MAGMA, kemiringan lereng DEM, dan kerusakan terkonfirmasi."
        action={
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-white/20 bg-[#173B75] px-3 py-1.5 text-[11px] text-white">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="inline-block h-1.5 w-4 rounded bg-emerald-400" />
              Direkomendasikan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-4 border-t-2 border-dashed border-blue-200" />
              Alternatif
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="inline-block w-4 border-t-2 border-dotted border-red-400" />
              Kerusakan
            </span>
          </div>
        }
      />

      <AttributionBanner attribution={attribution} compact />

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
              <option value="logistics_delivery">Distribusi Bahan Bantuan &amp; Logistik</option>
              <option value="evacuation">Evakuasi Warga ke Titik Aman / RS</option>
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
              Hindari otomatis kerusakan terkonfirmasi (<strong>Verified</strong>). Warning otomatis
              MAGMA &amp; DEM tetap ditampilkan langsung tanpa menunggu validasi manual.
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
            {loading ? "Menganalisis Rute & DEM..." : "Bandingkan 3 Alternatif Rute"}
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
              heightClass="h-[430px]"
              showRouteLegend
            />
          </div>
        </div>
      </div>

      {/* Perbandingan 3 Rute Sekaligus */}
      {loading && !plan && <RouteResultsSkeleton />}
      {plan && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#101D35]">
              Perbandingan Alternatif Rute ({plan.routes.length} Pilihan)
            </h2>
            <span className="font-mono text-[11px] text-slate-600">
              Kerusakan Verified dievaluasi: <strong>{plan.verifiedClosuresConsidered}</strong> ·
              Laporan Pending dicatat: <strong>{plan.unverifiedReportsNoted}</strong>
            </span>
          </div>

          <div className="grid gap-3 xl:grid-cols-3">
            {plan.routes.map((rt) => {
              const theme = getRouteCardTheme(rt.routeStatus);
              const impact = rt.impactLevel ?? "rendah";
              return (
                <article key={rt.id} className={`flex flex-col justify-between rounded-xl p-4 ${theme.cardClass}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide ${theme.badgeClass}`}
                      >
                        {theme.badgeText}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${getImpactBadge(impact)}`}
                      >
                        Dampak: {impact}
                      </span>
                    </div>

                    <h3 className="mt-2.5 text-sm font-bold text-[#101D35]">{rt.label}</h3>

                    <div
                      className={`mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs font-bold tabular-nums ${theme.metricClass}`}
                    >
                      <span>{rt.distanceKm} km</span>
                      <span>~{rt.durationMin} menit</span>
                      <span className="font-normal text-slate-600">
                        Warning otomatis: <strong>{rt.autoWarningCount ?? 0}</strong>
                      </span>
                    </div>

                    {/* Profil DEM */}
                    {rt.terrainProfile?.available && (
                      <div className="mt-2.5 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-700">
                        <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                          <span>PROFIL ELEVASI DEM</span>
                          <span>{rt.terrainProfile.source}</span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] font-semibold text-[#101D35]">
                          {rt.terrainProfile.minElevationM}-{rt.terrainProfile.maxElevationM} mdpl ·
                          Maks lereng {rt.terrainProfile.maxSlopePct}% ({rt.terrainProfile.steepSegmentCount} segmen curam)
                        </p>
                      </div>
                    )}

                    {/* Jenis Potensi Bahaya */}
                    {rt.detectedHazardTypes && rt.detectedHazardTypes.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {rt.detectedHazardTypes.map((type) => (
                          <span
                            key={type}
                            className="rounded bg-[#EEF4FC] px-2 py-0.5 text-[10px] font-medium text-[#173B75]"
                          >
                            {type}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Alasan Rekomendasi */}
                    <p className="mt-2.5 text-xs leading-5 text-slate-700">
                      <strong className="text-[#101D35]">Alasan:</strong>{" "}
                      {rt.recommendationReason || rt.advisorySummary}
                    </p>

                    {/* Daftar Warning Terpisah: Kerusakan Terkonfirmasi vs Warning Otomatis */}
                    {rt.warnings.length > 0 ? (
                      <div className="mt-2.5 space-y-1.5">
                        {rt.warnings.slice(0, 3).map((w, idx) => (
                          <div
                            key={`${w.refId}-${idx}`}
                            className={`rounded-md px-2.5 py-1.5 text-[11px] ${
                              w.sourceType === "verified_closure"
                                ? "border border-red-200 bg-red-100/70 text-red-950"
                                : "border border-amber-200 bg-amber-50 text-amber-950"
                            }`}
                          >
                            <div className="font-bold">
                              {w.sourceType === "verified_closure"
                                ? "[Kerusakan Terkonfirmasi] "
                                : "[Warning Otomatis] "}
                              {w.title}
                            </div>
                            <div className="mt-0.5 text-[10px] leading-4">{w.explanation}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2.5 rounded-md border border-emerald-200 bg-emerald-100/60 px-2.5 py-1.5 text-[11px] font-medium text-emerald-900">
                        Tidak terdeteksi penutupan Verified maupun lereng sangat curam.
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2 font-mono text-[10px] text-slate-500">
                    <span>{rt.provider}</span>
                    <span>Kerusakan Verified: {rt.confirmedDamageCount ?? 0}</span>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-600">
            <strong className="text-[#101D35]">Catatan &amp; Batasan:</strong>{" "}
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
