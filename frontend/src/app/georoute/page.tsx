"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownUp,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Loader2,
  Navigation,
  Route,
  ShieldCheck,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState } from "@/components/shared/DataState";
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
  loading: () => (
    <MapSkeleton className="h-[510px]" label="Memuat peta GeoRoute" />
  ),
});

function getRouteCardTheme(status: RouteCandidate["routeStatus"]) {
  if (status === "recommended_fastest") {
    return {
      cardClass: "border-2 border-emerald-500 bg-emerald-50/40",
      badgeClass: "bg-emerald-600 text-white",
      badgeText: "RUTE TERCEPAT · DIREKOMENDASIKAN",
      lineSampleClass: "h-2 w-8 rounded-full bg-emerald-600",
      metricClass: "text-emerald-900",
    };
  }
  if (status === "affected_damaged") {
    return {
      cardClass: "border-2 border-red-400 bg-red-50/50",
      badgeClass: "bg-red-600 text-white",
      badgeText: "JALUR RUSAK / TERBLOKIR · HINDARI",
      lineSampleClass: "w-8 border-t-4 border-dotted border-red-600",
      metricClass: "text-red-900 line-through decoration-red-400",
    };
  }
  return {
    cardClass: "border border-blue-300 bg-white",
    badgeClass: "bg-blue-600 text-white",
    badgeText: "RUTE ALTERNATIF CADANGAN",
    lineSampleClass: "w-8 border-t-4 border-dashed border-blue-600",
    metricClass: "text-blue-900",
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
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const routeAbortRef = useRef<AbortController | null>(null);

  const calculateRoute = useCallback(
    async (
      oLat: number,
      oLng: number,
      dLat: number,
      dLng: number,
      mission: EmergencyMissionType,
      avoid: boolean,
      externalSignal?: AbortSignal
    ) => {
      routeAbortRef.current?.abort();
      const controller = new AbortController();
      routeAbortRef.current = controller;

      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
          return;
        }
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }

      const signal = controller.signal;
      setLoading(true);
      setError(null);
      setPlan(null);
      setSelectedRouteId(null);
      if (
        !Number.isFinite(oLat) ||
        !Number.isFinite(oLng) ||
        !Number.isFinite(dLat) ||
        !Number.isFinite(dLng) ||
        oLat < -90 ||
        oLat > 90 ||
        dLat < -90 ||
        dLat > 90 ||
        oLng < -180 ||
        oLng > 180 ||
        dLng < -180 ||
        dLng > 180
      ) {
        setError("Periksa koordinat asal dan tujuan; lintang harus -90 hingga 90 dan bujur -180 hingga 180.");
        setLoading(false);
        externalSignal?.removeEventListener("abort", onExternalAbort);
        return;
      }
      try {
        const res = await fetch("/api/routing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal,
          body: JSON.stringify({
            origin: { lat: Number(oLat), lng: Number(oLng) },
            destination: { lat: Number(dLat), lng: Number(dLng) },
            missionType: mission,
            avoidVerifiedClosures: avoid,
          }),
        });
        if (signal.aborted) return;
        const json = await res.json();
        if (signal.aborted) return;
        if (!res.ok || !json.success) {
          setPlan(null);
          setSelectedRouteId(null);
          setError(json.error || "Gagal menghitung rute.");
        } else {
          setPlan(json.data);
          const preferredRoute =
            json.data.routes.find(
              (route: RouteCandidate) => route.routeStatus === "recommended_fastest"
            ) ?? json.data.routes[0];
          setSelectedRouteId(preferredRoute?.id ?? null);
          if (json.attribution) setAttribution(json.attribution);
        }
      } catch (err) {
        if (signal.aborted || (err instanceof Error && err.name === "AbortError")) return;
        setPlan(null);
        setError("Gagal menghubungi layanan routing GEOCHAIN.");
      } finally {
        externalSignal?.removeEventListener("abort", onExternalAbort);
        if (!signal.aborted) setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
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
    // This initial effect starts the route request; subsequent preset changes run from the select handler.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void calculateRoute(oLat, oLng, dLat, dLng, missionType, avoidVerified, controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    calculateRoute(originLat, originLng, destLat, destLng, missionType, avoidVerified);
  }

  function handlePresetChange(nextPresetId: string) {
    const nextPreset =
      STUDY_AREA_PRESETS.find((area) => area.id === nextPresetId) ?? STUDY_AREA_PRESETS[0];
    const oLat = nextPreset.defaultOrigin.coordinate.lat;
    const oLng = nextPreset.defaultOrigin.coordinate.lng;
    const hasQueryDest =
      nextPresetId === initialPreset &&
      qDestLat !== null &&
      qDestLng !== null &&
      Number.isFinite(Number(qDestLat)) &&
      Number.isFinite(Number(qDestLng));
    const dLat = hasQueryDest ? Number(qDestLat) : nextPreset.defaultDestination.coordinate.lat;
    const dLng = hasQueryDest ? Number(qDestLng) : nextPreset.defaultDestination.coordinate.lng;

    setPresetId(nextPresetId);
    setOriginLat(oLat);
    setOriginLng(oLng);
    setDestLat(dLat);
    setDestLng(dLng);
    calculateRoute(oLat, oLng, dLat, dLng, missionType, avoidVerified);
  }

  function handleSwapLocations() {
    setOriginLat(destLat);
    setOriginLng(destLng);
    setDestLat(originLat);
    setDestLng(originLng);
    calculateRoute(destLat, destLng, originLat, originLng, missionType, avoidVerified);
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
    <div className="space-y-5">
      <PageHeader
        eyebrow="Perencanaan Rute"
        title="GeoRoute — Perencanaan Rute Evakuasi &amp; Distribusi Bantuan"
        description={
          <>
            Memisahkan secara visual <strong>rute tercepat bebas hambatan (hijau utuh)</strong>{" "}
            dengan <strong>jalur terdampak jalan rusak terverifikasi (merah titik-titik)</strong>.
          </>
        }
        action={
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-blue-100 bg-white/90 px-3.5 py-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
              <span className="inline-block h-1.5 w-5 rounded bg-emerald-600" />
              Rute Tercepat
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-blue-800">
              <span className="inline-block w-5 border-t-[3px] border-dashed border-blue-600" />
              Alternatif
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-red-800">
              <span className="inline-block w-5 border-t-[3px] border-dotted border-red-600" />
              Jalur Rusak
            </span>
          </div>
        }
      />

      <AttributionBanner attribution={attribution} compact />

      {feed?.failedFeeds && feed.failedFeeds.length > 0 && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
        >
          Sebagian data MAGMA gagal dimuat. Daftar kejadian mungkin tidak lengkap.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <form
          onSubmit={handlePlanRoute}
          className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700">Koridor Area Studi</label>
            <select
              value={presetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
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
            <label className="block text-xs font-semibold text-slate-700">Jenis Misi Armada</label>
            <select
              value={missionType}
              onChange={(e) => setMissionType(e.target.value as EmergencyMissionType)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
            >
              <option value="evacuation">Evakuasi Warga ke Titik Aman / RS</option>
              <option value="logistics_delivery">Distribusi Bahan Bantuan &amp; Logistik</option>
              <option value="medical_ambulance">Akses Ambulans &amp; Medis Darurat</option>
            </select>
          </div>

          {/* Titik A */}
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700 text-[10px] text-white">
                  A
                </span>
                Titik Asal / Posko
              </span>
              <button
                type="button"
                onClick={() => setPickMode(pickMode === "origin" ? null : "origin")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  pickMode === "origin"
                    ? "bg-emerald-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Crosshair className="h-3 w-3" />
                {pickMode === "origin" ? "Klik di Peta..." : "Pilih di Peta"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={-90}
                max={90}
                step="0.0001"
                value={originLat}
                onChange={(e) => setOriginLat(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                aria-label="Origin Latitude"
              />
              <input
                type="number"
                required
                min={-180}
                max={180}
                step="0.0001"
                value={originLng}
                onChange={(e) => setOriginLng(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                aria-label="Origin Longitude"
              />
            </div>
          </div>

          {/* Titik B */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSwapLocations}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50"
            >
              <ArrowDownUp className="h-3.5 w-3.5" />
              Tukar asal dan tujuan
            </button>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-700 text-[10px] text-white">
                  B
                </span>
                Titik Tujuan / Fasilitas
              </span>
              <button
                type="button"
                onClick={() => setPickMode(pickMode === "destination" ? null : "destination")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  pickMode === "destination"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Crosshair className="h-3 w-3" />
                {pickMode === "destination" ? "Klik di Peta..." : "Pilih di Peta"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={-90}
                max={90}
                step="0.0001"
                value={destLat}
                onChange={(e) => setDestLat(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                aria-label="Destination Latitude"
              />
              <input
                type="number"
                required
                min={-180}
                max={180}
                step="0.0001"
                value={destLng}
                onChange={(e) => setDestLng(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                aria-label="Destination Longitude"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={avoidVerified}
              onChange={(e) => setAvoidVerified(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Aktifkan pengalihan otomatis terhadap jalan rusak/tutup berstatus{" "}
              <strong>Verified</strong> (laporan <em>Pending</em> tetap dicatat sebagai peringatan).
            </span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Navigation className="h-4 w-4" />
            )}
            Analisis &amp; Bandingkan Rute
          </button>
        </form>

        <div className="space-y-2 lg:col-span-8">
          {pickMode && (
            <div className="rounded-xl border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-medium text-blue-900">
              Klik titik pada peta di bawah untuk menetapkan koordinat{" "}
              <strong>{pickMode === "origin" ? "Titik A (Asal)" : "Titik B (Tujuan)"}</strong>.
            </div>
          )}
          <div aria-busy={loading}>
            {loading && plan === null && (
              <p role="status" className="mb-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900">
                Menghitung rute berdasarkan titik dan kondisi yang dipilih…
              </p>
            )}
            <GeoChainMap
              center={{ lat: (originLat + destLat) / 2, lng: (originLng + destLng) / 2 }}
              zoom={11}
              hazards={hazards}
              reports={reports}
              routes={plan?.routes ?? []}
              selectedRouteId={selectedRouteId}
              selectedOrigin={{ lat: originLat, lng: originLng }}
              selectedDestination={{ lat: destLat, lng: destLng }}
              onMapClick={handleMapClick}
              heightClass="h-[510px]"
              showRouteLegend
            />
          </div>
        </div>
      </div>

      {/* Hasil Perbandingan Rute */}
      {loading && <RouteResultsSkeleton />}
      {plan && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Route className="h-4 w-4 text-emerald-700" />
              Perbandingan Rute Tercepat vs Jalur Terdampak ({plan.routes.length} Koridor)
            </h2>
            <span className="text-xs text-slate-500">
              Penutupan Verified dievaluasi: <strong>{plan.verifiedClosuresConsidered}</strong> ·
              Laporan Pending dicatat: <strong>{plan.unverifiedReportsNoted}</strong>
            </span>
          </div>

          {plan.routes.length === 0 ? (
            <EmptyState
              title="Tidak ada rute yang tersedia"
              description="Layanan routing tidak mengembalikan koridor untuk pasangan titik ini. Periksa titik atau coba lagi."
            />
          ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {plan.routes.map((rt) => {
              const theme = getRouteCardTheme(rt.routeStatus);
              const fastest = plan.routes[0];
              const diffMin = fastest ? rt.durationMin - fastest.durationMin : 0;
              const diffKm = fastest ? Number((rt.distanceKm - fastest.distanceKm).toFixed(1)) : 0;
              const tradeoffNote =
                rt.routeStatus === "affected_damaged"
                  ? "Memotong hambatan jalan terverifikasi — jangan dilalui sebelum ada pembukaan resmi."
                  : rt.id === fastest?.id
                    ? rt.warnings.length > 0
                      ? `Rute tercepat, namun memiliki ${rt.warnings.length} peringatan kewaspadaan pada koridor.`
                      : "Rute tercepat dengan tingkat paparan paling rendah pada data saat ini."
                    : `${diffMin >= 0 ? `+${diffMin}` : diffMin} menit (${diffKm >= 0 ? `+${diffKm}` : diffKm} km) dibanding rute utama · ${
                        rt.warnings.length < (fastest?.warnings.length ?? 0)
                          ? "peringatan risiko paparan lebih sedikit."
                          : rt.warnings.length === 0
                            ? "bebas peringatan penutupan terverifikasi."
                            : `${rt.warnings.length} catatan kewaspadaan pada koridor.`
                      }`;
              const impactBadge =
                rt.impactLevel === "tinggi"
                  ? { text: "Potensi Dampak: Tinggi", cls: "bg-red-100 text-red-900 border-red-200" }
                  : rt.impactLevel === "sedang"
                    ? { text: "Potensi Dampak: Sedang", cls: "bg-amber-100 text-amber-900 border-amber-200" }
                    : { text: "Potensi Dampak: Rendah", cls: "bg-emerald-100 text-emerald-900 border-emerald-200" };
              const isSelected = selectedRouteId === rt.id;
              return (
                <article
                  key={rt.id}
                  className={`rounded-2xl p-5 shadow-sm transition ${theme.cardClass} ${
                    isSelected ? "ring-2 ring-slate-900 ring-offset-2" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wide ${theme.badgeClass}`}
                    >
                      {rt.routeStatus === "recommended_fastest" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : rt.routeStatus === "affected_damaged" ? (
                        <AlertOctagon className="h-3.5 w-3.5" />
                      ) : null}
                      {theme.badgeText}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className={`inline-block ${theme.lineSampleClass}`} />
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                        {rt.provider}
                      </span>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedRouteId(rt.id)}
                        className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                          isSelected
                            ? "bg-blue-700 text-white"
                            : "border border-blue-200 bg-white text-blue-800 hover:bg-blue-50"
                        }`}
                      >
                        {isSelected ? "Ditampilkan di peta" : "Tampilkan di peta"}
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-slate-900">{rt.label}</h3>

                  <div className={`mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm font-bold ${theme.metricClass}`}>
                    <span>Jarak: {rt.distanceKm} km</span>
                    <span>Estimasi: ~{rt.durationMin} menit</span>
                    <span>Warning: {rt.warnings.length}</span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className={`rounded-md border px-2 py-0.5 font-semibold ${impactBadge.cls}`}>
                      {impactBadge.text}
                    </span>
                    {rt.terrainProfile?.available && (
                      <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700">
                        Elevasi: {rt.terrainProfile.minElevationM}–{rt.terrainProfile.maxElevationM} mdpl ·
                        Lereng maks {rt.terrainProfile.maxSlopePct}%
                      </span>
                    )}
                  </div>

                  <p className="mt-2 rounded-lg bg-slate-900/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                    <strong>Perbandingan:</strong> {tradeoffNote}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-slate-700">
                    {rt.advisorySummary}
                  </p>

                  {rt.routeStatus !== "affected_damaged" && (
                    <button
                      type="button"
                      onClick={() => setSelectedRouteId(rt.id)}
                      className={`mt-3 w-full rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                        isSelected
                          ? "bg-slate-900 text-white"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {isSelected ? "✓ Rute Operasional Dipilih" : "Pilih Sebagai Rute Operasional"}
                    </button>
                  )}

                  {rt.warnings.length > 0 ? (
                    <div className="mt-3.5 space-y-2">
                      {rt.warnings.map((w, idx) => (
                        <div
                          key={`${w.refId}-${idx}`}
                          className={`flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] ${
                            w.severity === "critical"
                              ? "border border-red-200 bg-red-100/70 text-red-950"
                              : "border border-amber-200 bg-amber-50 text-amber-950"
                          }`}
                        >
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <div>
                            <div className="font-bold">{w.title}</div>
                            <div className="mt-0.5 leading-relaxed">{w.explanation}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-100/60 px-3 py-2 text-[11px] font-medium text-emerald-900">
                      <ShieldCheck className="h-4 w-4 shrink-0" />
                      Tidak ditemukan perpotongan penutupan terverifikasi saat kalkulasi; kondisi lapangan dapat berubah.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          )}

          {!plan.routes.some((route) => route.isAlternative) && plan.routes.length > 0 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Layanan routing tidak menyediakan rute alternatif untuk pasangan titik ini.
            </p>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-100 p-3.5 text-[11px] text-slate-600">
            <strong>Batasan &amp; Catatan Operasional:</strong>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {plan.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GeoRoutePage() {
  return (
    <Suspense
      fallback={<GeoRouteSkeleton />}
    >
      <GeoRouteContent />
    </Suspense>
  );
}
