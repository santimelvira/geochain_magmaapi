"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Clock,
  Compass,
  Database,
  ExternalLink,
  Info,
  MapPin,
  Mountain,
  RefreshCw,
  ShieldAlert,
  Wind,
} from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { EmptyState, ErrorState } from "@/components/shared/DataState";
import { PageHeader } from "@/components/shared/PageHeader";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { MapSkeleton, Skeleton } from "@/components/shared/Skeletons";
import {
  MAGMA_ATTRIBUTION_SOURCE,
  MAGMA_OFFICIAL_URL,
  VOLCANO_LEVEL_MAP,
} from "@/constants/attribution";
import { fetchApiEnvelope, getErrorMessage } from "@/services/api";
import {
  buildMagmaMetadataEntries,
  decodeEventId,
  eventCategoryLabel,
  extractAshObservation,
  findEventById,
  findMatchedVolcano,
  formatWibDate,
  resolveAdministrativeRegion,
  resolveRecommendedRadius,
} from "@/utils/hazardDetail";
import type {
  DataAttribution,
  HazardFeedPayload,
  MagmaLocationAwareness,
} from "@/types";

const HazardDetailMap = dynamic(() => import("@/components/map/HazardDetailMap"), {
  ssr: false,
  loading: () => (
    <MapSkeleton
      className="h-[320px] sm:h-[400px]"
      label="Memuat peta lokasi dan area dampak"
    />
  ),
});

export default function HazardEventDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = typeof params?.id === "string" ? params.id : "";
  const eventId = useMemo(() => decodeEventId(rawId), [rawId]);

  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [krbData, setKrbData] = useState<MagmaLocationAwareness | null>(null);
  const [krbAttribution, setKrbAttribution] = useState<DataAttribution | null>(null);
  const [krbLoading, setKrbLoading] = useState(false);
  const [krbError, setKrbError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchApiEnvelope<HazardFeedPayload>("/api/magma", controller.signal)
      .then((response) => {
        setFeed(response.data);
        setAttribution(response.attribution ?? null);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(
            getErrorMessage(error, "Gagal memuat detail kejadian dari API MAGMA.")
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const event = useMemo(() => findEventById(feed, eventId), [feed, eventId]);
  const matchedVolcano = useMemo(
    () => findMatchedVolcano(feed, event),
    [feed, event]
  );

  useEffect(() => {
    if (!event) return;
    const { lat, lng } = event.coordinate;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (controller.signal.aborted) return;
      setKrbLoading(true);
      setKrbError(null);
    });

    fetchApiEnvelope<MagmaLocationAwareness>(
      `/api/magma/location?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
      controller.signal
    )
      .then((response) => {
        setKrbData(response.data);
        setKrbAttribution(response.attribution ?? null);
        setKrbError(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setKrbData(null);
          setKrbAttribution(null);
          setKrbError(
            getErrorMessage(error, "Konteks KRB resmi tidak tersedia untuk koordinat ini.")
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setKrbLoading(false);
      });

    return () => controller.abort();
  }, [event]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);
    setKrbData(null);
    setKrbAttribution(null);
    setKrbError(null);
    setReloadKey((key) => key + 1);
  }

  const metadataEntries = useMemo(
    () => (event ? buildMagmaMetadataEntries(event, matchedVolcano) : []),
    [event, matchedVolcano]
  );

  const ashObservation = useMemo(
    () => (event ? extractAshObservation(event, matchedVolcano) : null),
    [event, matchedVolcano]
  );

  const { radiusKm: recommendedRadiusKm, sourceNote: recommendedRadiusSource } =
    useMemo(
      () =>
        event
          ? resolveRecommendedRadius(event, matchedVolcano)
          : { radiusKm: null, sourceNote: null },
      [event, matchedVolcano]
    );

  const administrativeRegion = useMemo(
    () =>
      event ? resolveAdministrativeRegion(event, matchedVolcano, krbData) : null,
    [event, matchedVolcano, krbData]
  );

  const isVolcanicEvent =
    event?.category === "eruption" || event?.category === "volcano";

  const activeLevel =
    event?.officialLevel ?? matchedVolcano?.officialLevel ?? null;
  const statusBadgeClass =
    activeLevel && VOLCANO_LEVEL_MAP[activeLevel]
      ? VOLCANO_LEVEL_MAP[activeLevel].badgeClass
      : event?.category === "eruption"
        ? "border-red-300 bg-red-100 text-red-900"
        : "border-slate-200 bg-slate-100 text-slate-800";

  const hasAshTextDetails = Boolean(
    ashObservation?.observedDirection || ashObservation?.observedColumnHeight
  );

  return (
    <div className="space-y-6">
      {/* 1. HEADER DETAIL KEJADIAN */}
      <PageHeader
        eyebrow={
          event
            ? `Detail Kejadian · ${eventCategoryLabel(event.category)}`
            : "Detail Kejadian Kebencanaan"
        }
        title={event ? event.title : "Detail Kejadian MAGMA Indonesia"}
        description={
          event
            ? `${administrativeRegion || event.region} · Data resmi ditampilkan sesuai feed MAGMA Indonesia, PVMBG tanpa perubahan status atau prakiraan ulang.`
            : "Informasi detail kejadian geologi resmi yang diterima dari layanan MAGMA Indonesia, PVMBG."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
            <button
              type="button"
              onClick={handleRetry}
              disabled={loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Muat ulang
            </button>
          </div>
        }
      />

      {loading && !feed ? (
        <div
          role="status"
          aria-label="Memuat detail kejadian"
          aria-busy="true"
          className="space-y-5"
        >
          <div className="rounded-2xl border border-blue-100 bg-white p-5">
            <Skeleton className="h-5 w-48" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
              <Skeleton className="h-20 rounded-xl" />
            </div>
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-5">
            <Skeleton className="h-5 w-52" />
            <MapSkeleton
              className="mt-4 h-[320px] sm:h-[400px]"
              label="Memuat peta lokasi dan area dampak"
            />
          </div>
          <div className="rounded-2xl border border-blue-100 bg-white p-5">
            <Skeleton className="h-5 w-44" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
              <Skeleton className="h-16 rounded-xl" />
            </div>
          </div>
        </div>
      ) : loadError && !feed ? (
        <ErrorState
          title="Data detail kejadian tidak tersedia"
          description={loadError}
          onRetry={handleRetry}
        />
      ) : !event ? (
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm shadow-blue-900/5">
          <EmptyState
            title="Detail kejadian tidak ditemukan"
            description={
              eventId
                ? `Kejadian dengan identifier "${eventId}" tidak tersedia pada feed MAGMA yang diterima saat ini.`
                : "Identifier kejadian tidak valid atau tidak tersedia."
            }
          />
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#101D35] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#172B4D]"
            >
              <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
              Kembali ke Dashboard
            </Link>
            <Link
              href="/hazards"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Buka Hazard Monitor
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 2. RINGKASAN INFORMASI KEJADIAN */}
          <section
            aria-label="Ringkasan informasi kejadian"
            className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Ringkasan Informasi Kejadian"
              description="Atribut utama kejadian geologi sesuai data resmi MAGMA Indonesia."
              action={
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${statusBadgeClass}`}
                >
                  {event.officialStatus}
                </span>
              }
            />

            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField
                icon={Mountain}
                label="Nama Gunung Api / Kejadian"
                value={event.title}
              />
              <DetailField
                icon={Activity}
                label="Status / Tingkat Aktivitas"
                value={event.officialStatus || "Tidak tersedia"}
                subvalue={
                  matchedVolcano && matchedVolcano.id !== event.id
                    ? `Status gunung api: ${matchedVolcano.officialStatus}`
                    : undefined
                }
              />
              <DetailField
                icon={MapPin}
                label="Lokasi"
                value={administrativeRegion || event.region || "Lokasi tidak tersedia"}
                subvalue={`Koordinat: ${event.coordinate.lat.toFixed(5)}, ${event.coordinate.lng.toFixed(5)}`}
              />
              <DetailField
                icon={Clock}
                label="Waktu Kejadian / Pembaruan"
                value={formatWibDate(event.publishedAt)}
                subvalue={
                  attribution?.fetchedAt
                    ? `Diperbarui server: ${formatWibDate(attribution.fetchedAt)}`
                    : undefined
                }
              />
              <DetailField
                icon={Info}
                label="Kategori & Identifier"
                value={eventCategoryLabel(event.category)}
                subvalue={`ID: ${event.id}`}
              />
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5">
                <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5 text-[#2563EB]" />
                  Sumber Informasi
                </dt>
                <dd className="mt-1.5 text-sm font-semibold text-[#101D35]">
                  {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE}
                </dd>
                <a
                  href={
                    event.sourceUrl || attribution?.officialPortalUrl || MAGMA_OFFICIAL_URL
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] underline underline-offset-2 hover:text-[#172B4D]"
                >
                  Buka referensi resmi MAGMA
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
              </div>
            </dl>

            <div className="mt-4 rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wide text-[#101D35]">
                Informasi Kejadian
              </h3>
              {event.summary ? (
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-800">
                  {event.summary}
                </p>
              ) : (
                <p className="mt-2 text-xs italic text-slate-500">
                  Deskripsi kejadian tidak tersedia pada respons API MAGMA.
                </p>
              )}
            </div>
          </section>

          {/* 3. PETA LOKASI DAN AREA DAMPAK */}
          <section
            aria-label="Peta lokasi dan area dampak"
            className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Peta Lokasi dan Area Dampak"
              description="Visualisasi titik kejadian, radius rekomendasi resmi, dan konteks KRB yang tersedia tanpa geometri asumsi."
              action={
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/map"
                    className="text-xs font-semibold text-[#2563EB] hover:text-[#172B4D]"
                  >
                    Buka Disaster Map
                  </Link>
                  <Link
                    href="/georoute"
                    className="text-xs font-semibold text-[#101D35] hover:text-[#2563EB]"
                  >
                    Tinjau di GeoRoute
                  </Link>
                </div>
              }
            />

            <div className="mt-4">
              <HazardDetailMap
                event={event}
                matchedVolcano={matchedVolcano}
                recommendedRadiusKm={recommendedRadiusKm}
                recommendedRadiusSource={recommendedRadiusSource}
                krbData={krbData}
                krbAttribution={krbAttribution}
                administrativeRegion={administrativeRegion}
                feedAttribution={attribution}
              />
            </div>
          </section>

          {/* 4. INFORMASI TAMBAHAN MAGMA (DIPINDAHKAN KE BAWAH PETA) */}
          <section
            aria-label="Informasi tambahan MAGMA"
            className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Informasi Tambahan MAGMA"
              description="Parameter teknis tambahan yang tersedia pada payload API MAGMA Indonesia."
            />

            {metadataEntries.length > 0 ? (
              <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {metadataEntries.map((entry) => (
                  <div
                    key={entry.label}
                    className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      {entry.label}
                    </dt>
                    <dd className="mt-1.5 break-words text-sm font-semibold text-[#101D35]">
                      {entry.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title="Belum ada parameter tambahan"
                  description="Sumber API MAGMA tidak menyertakan metadata teknis tambahan untuk kejadian ini."
                />
              </div>
            )}
          </section>

          {/* 5. INFORMASI JANGKAUAN ABU VULKANIK */}
          <section
            aria-label="Informasi jangkauan abu vulkanik"
            className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Jangkauan Abu Vulkanik (Volcanic Ash Impact)"
              description="Informasi sebaran abu vulkanik berdasarkan observasi atau prakiraan resmi yang tersedia."
              action={
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                    hasAshTextDetails
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-slate-200 bg-slate-100 text-slate-700"
                  }`}
                >
                  <Wind aria-hidden="true" className="h-3.5 w-3.5" />
                  {hasAshTextDetails ? "Observasi Teks VEN" : "Data Spasial Belum Tersedia"}
                </span>
              }
            />

            {!isVolcanicEvent ? (
              <div className="mt-4">
                <EmptyState
                  title="Tidak berlaku untuk kategori non-vulkanik"
                  description="Informasi sebaran abu vulkanik hanya relevan untuk kejadian gunung api dan letusan gunung api."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {!hasAshTextDetails && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-5 text-amber-950"
                  >
                    <AlertTriangle
                      aria-hidden="true"
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                    />
                    <div>
                      <p className="font-bold">Data jangkauan abu vulkanik belum tersedia</p>
                      <p className="mt-0.5 text-amber-900">
                        Endpoint <code>/api/magma</code> saat ini belum menyertakan payload
                        terstruktur VONA (<code>/api/v2/volcano/vona</code>) maupun poligon
                        sebaran abu vulkanik. GEOCHAIN tidak mengarang arah maupun jarak abu.
                      </p>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[520px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-[#F5F7FB] text-[11px] uppercase tracking-wide text-slate-600">
                        <th className="px-4 py-2.5">Informasi</th>
                        <th className="px-4 py-2.5">Nilai</th>
                        <th className="px-4 py-2.5">Klasifikasi Data</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Arah sebaran abu
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {ashObservation?.observedDirection ??
                            "Data jangkauan abu vulkanik belum tersedia"}
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge
                            kind={ashObservation?.observedDirection ? "observasi" : "kosong"}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Tinggi kolom abu teramati
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {ashObservation?.observedColumnHeight ??
                            "Tidak tercatat pada teks laporan saat ini"}
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge
                            kind={ashObservation?.observedColumnHeight ? "observasi" : "kosong"}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Jarak / jangkauan sebaran abu
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          Data jarak/jangkauan sebaran abu belum tersedia dari sumber resmi
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge kind="kosong" />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Wilayah administratif berpotensi terdampak abu
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          Daftar wilayah terdampak abu belum tersedia dari sumber resmi
                          {administrativeRegion
                            ? ` (lokasi gunung api: ${administrativeRegion})`
                            : ""}
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge kind="potensi" />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Status VONA (Prakiraan / Advisory Penerbangan)
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {ashObservation?.hasVonaFlag === true
                            ? "Indikator VONA aktif pada daftar gunung api MAGMA, namun detail arah/ketinggian VONA belum ditarik oleh endpoint /api/magma."
                            : ashObservation?.hasVonaFlag === false
                              ? "Tidak ada VONA aktif tercatat pada daftar gunung api MAGMA."
                              : "Informasi VONA tidak tersedia untuk entri ini."}
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge kind="prakiraan" />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">
                          Waktu pengamatan / pembaruan
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {formatWibDate(event.publishedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <AshDataKindBadge kind="observasi" />
                        </td>
                      </tr>
                      <tr>
                        <td className="px-4 py-3 font-semibold text-[#101D35]">Sumber</td>
                        <td className="px-4 py-3 text-slate-700">
                          {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-[11px] font-medium text-slate-500">Resmi</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-[11px] leading-5 text-slate-500">
                  Catatan penting: Arah kolom abu atau arah angin pada observasi visual merupakan
                  indikasi arah pergerakan saat pengamatan, <strong>bukan bukti</strong> bahwa abu
                  telah mencapai suatu wilayah administratif dan tidak menentukan radius sebaran abu.
                </p>
              </div>
            )}
          </section>

          {/* 6. INFORMASI ZONA BAHAYA DAN REKOMENDASI KEWASPADAAN */}
          <section
            aria-label="Informasi zona bahaya dan rekomendasi kewaspadaan"
            className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Zona Bahaya dan Rekomendasi Kewaspadaan"
              description="Pemisahan tegas antara sebaran abu vulkanik, Kawasan Rawan Bencana (KRB), dan zona rekomendasi aktivitas resmi."
            />

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {/* A. Sebaran Abu Vulkanik */}
              <article className="flex flex-col rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#101D35]">
                    A. Sebaran Abu Vulkanik
                  </h3>
                  <span className="shrink-0 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    Observasi / Prakiraan
                  </span>
                </div>
                <p className="mt-2 flex-1 text-xs leading-5 text-slate-700">
                  {ashObservation?.observedDirection
                    ? `Observasi teks resmi mencatat pergerakan kolom abu ke arah ${ashObservation.observedDirection}. Jangkauan jarak dan poligon sebaran abu belum tersedia.`
                    : "Data observasi arah maupun prakiraan spasial sebaran abu vulkanik belum tersedia pada feed MAGMA saat ini."}
                </p>
                <dl className="mt-3 space-y-1 border-t border-amber-200/70 pt-2.5 text-[11px] text-slate-600">
                  <div>
                    <dt className="inline font-semibold">Sumber: </dt>
                    <dd className="inline">{MAGMA_ATTRIBUTION_SOURCE} (VEN/VONA)</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">Pembaruan: </dt>
                    <dd className="inline">{formatWibDate(event.publishedAt)}</dd>
                  </div>
                </dl>
              </article>

              {/* B. Kawasan Rawan Bencana (KRB) */}
              <article className="flex flex-col rounded-xl border border-blue-200 bg-blue-50/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#101D35]">
                    B. Kawasan Rawan Bencana (KRB)
                  </h3>
                  <span className="shrink-0 rounded-full border border-blue-300 bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-900">
                    Zona Resmi PVMBG
                  </span>
                </div>
                <div className="mt-2 flex-1 text-xs leading-5 text-slate-700">
                  {krbLoading ? (
                    <p className="text-slate-500">Memeriksa konteks KRB resmi pada koordinat...</p>
                  ) : krbError ? (
                    <p className="text-slate-600">
                      Lookup KRB titik koordinat tidak tersedia ({krbError}). Poligon KRB I/II/III
                      belum tersedia.
                    </p>
                  ) : krbData ? (
                    <div className="space-y-1.5">
                      <p>
                        <strong>KRB Gunung Api (titik koordinat):</strong>{" "}
                        {krbData.volcano
                          ? `${krbData.volcano.namobj ?? "Teridentifikasi"}${
                              krbData.volcano.remark ? ` — ${krbData.volcano.remark}` : ""
                            }`
                          : "Tidak berada dalam zona KRB gunung api pada titik ini."}
                      </p>
                      {krbData.volcano_advisory && (
                        <p className="text-[11px] text-amber-900">
                          <strong>Overlay Pemodelan Provisi:</strong>{" "}
                          {String(
                            krbData.volcano_advisory.namobj ||
                              krbData.volcano_advisory.remark ||
                              "Informasi pemodelan provisi tersedia (bukan level KRB resmi)"
                          )}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-500">
                        Catatan: Endpoint <code>/api/magma/location</code> menyediakan pemeriksaan
                        point-in-polygon; geometri poligon KRB I, KRB II, dan KRB III belum tersedia
                        di peta.
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-600">
                      Data KRB belum tersedia untuk koordinat kejadian ini.
                    </p>
                  )}
                </div>
                <dl className="mt-3 space-y-1 border-t border-blue-200/70 pt-2.5 text-[11px] text-slate-600">
                  <div>
                    <dt className="inline font-semibold">Sumber: </dt>
                    <dd className="inline">MAGMA Geospatial (my-location)</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">Pembaruan: </dt>
                    <dd className="inline">
                      {krbAttribution?.fetchedAt
                        ? formatWibDate(krbAttribution.fetchedAt)
                        : "Belum tersedia"}
                    </dd>
                  </div>
                </dl>
              </article>

              {/* C. Radius atau Zona Rekomendasi Aktivitas */}
              <article className="flex flex-col rounded-xl border border-red-200 bg-red-50/40 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#101D35]">
                    C. Radius Rekomendasi Aktivitas
                  </h3>
                  <span className="shrink-0 rounded-full border border-red-300 bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-900">
                    Zona Rekomendasi Resmi
                  </span>
                </div>
                <p className="mt-2 flex-1 text-xs leading-5 text-slate-700">
                  {recommendedRadiusKm !== null
                    ? `Radius rekomendasi aktivitas: ${recommendedRadiusKm} km dari pusat aktivitas. (${recommendedRadiusSource}). Batas ini adalah zona larangan/kewaspadaan aktivitas gunung api, bukan jangkauan abu.`
                    : "Radius rekomendasi aktivitas spesifik belum tersedia pada data kejadian ini."}
                </p>
                <dl className="mt-3 space-y-1 border-t border-red-200/70 pt-2.5 text-[11px] text-slate-600">
                  <div>
                    <dt className="inline font-semibold">Sumber: </dt>
                    <dd className="inline">{MAGMA_ATTRIBUTION_SOURCE}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">Pembaruan: </dt>
                    <dd className="inline">{formatWibDate(event.publishedAt)}</dd>
                  </div>
                </dl>
              </article>
            </div>

            {/* Informasi Pendukung Dampak & Kewaspadaan */}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#101D35]">
                  <ShieldAlert aria-hidden="true" className="h-4 w-4 text-[#DC2626]" />
                  Rekomendasi Kewaspadaan &amp; Zona Dihindari
                </h3>
                {event.officialRecommendation ? (
                  <p className="mt-2 whitespace-pre-line text-xs leading-6 text-slate-800">
                    {event.officialRecommendation}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">
                    Teks rekomendasi resmi tidak disertakan pada entri kejadian ini; rujuk status
                    resmi PVMBG untuk panduan kawasan yang perlu dihindari.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#101D35]">
                  <Compass aria-hidden="true" className="h-4 w-4 text-[#2563EB]" />
                  Ringkasan Konteks Dampak &amp; Batasan Operasional
                </h3>
                <dl className="mt-2 space-y-1.5 text-xs text-slate-700">
                  <div>
                    <dt className="inline font-semibold text-[#101D35]">Jenis ancaman: </dt>
                    <dd className="inline">{eventCategoryLabel(event.category)}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-[#101D35]">
                      Wilayah konteks koordinat:{" "}
                    </dt>
                    <dd className="inline">
                      {administrativeRegion || event.region || "Tidak tersedia"}
                    </dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold text-[#101D35]">
                      Waktu berlaku / terbit informasi:{" "}
                    </dt>
                    <dd className="inline">{formatWibDate(event.publishedAt)}</dd>
                  </div>
                </dl>
                <p className="mt-3 rounded-lg border border-blue-200 bg-white px-3 py-2 text-[11px] leading-5 text-slate-600">
                  Informasi potensi dampak dan sebaran abu vulkanik pada halaman ini{" "}
                  <strong>dibedakan dari laporan kondisi jalan GeoTrust</strong>. Potensi abu
                  vulkanik atau kedekatan geografis tidak berarti jalan rusak/tertutup dan tidak
                  mengubah status GeoTrust maupun penghindaran rute GeoRoute secara otomatis.
                </p>
              </div>
            </div>
          </section>

          {/* 7. SUMBER DATA DAN WAKTU PEMBARUAN */}
          <section
            aria-label="Sumber data dan waktu pembaruan"
            className="space-y-3 rounded-2xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5 sm:p-5"
          >
            <SectionHeader
              title="Sumber Data dan Waktu Pembaruan"
              description="Transparansi asal data, waktu pengambilan server, dan masa berlaku cache."
              action={
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Database aria-hidden="true" className="h-3.5 w-3.5 text-[#2563EB]" />
                  Audit Atribusi
                </span>
              }
            />

            <AttributionBanner attribution={attribution} />

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F5F7FB] text-[11px] uppercase tracking-wide text-slate-600">
                    <th className="px-4 py-2.5">Layanan / Sumber</th>
                    <th className="px-4 py-2.5">Endpoint Internal</th>
                    <th className="px-4 py-2.5">Waktu Terbit / Pembaruan</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#101D35]">
                      {attribution?.source ?? MAGMA_ATTRIBUTION_SOURCE}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                      /api/magma
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      Terbit: {formatWibDate(event.publishedAt)} · Diambil:{" "}
                      {formatWibDate(attribution?.fetchedAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          attribution?.isStale
                            ? "bg-amber-100 text-amber-900"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {attribution?.isStale ? "Cache kedaluwarsa" : "Tersedia"}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#101D35]">
                      MAGMA Geospatial KRB (Point-in-Polygon)
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                      /api/magma/location
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {krbAttribution?.fetchedAt
                        ? `Diambil: ${formatWibDate(krbAttribution.fetchedAt)}`
                        : "Belum tersedia"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          krbData
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {krbLoading ? "Memuat" : krbData ? "Tersedia" : "Tidak tersedia"}
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[#101D35]">
                      OpenStreetMap Basemap
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                      tile.openstreetmap.org
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">Sesuai tile layanan publik OSM</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                        Aktif
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

interface DetailFieldProps {
  icon: typeof Mountain;
  label: string;
  value: string;
  subvalue?: string;
}

function DetailField({ icon: Icon, label, value, subvalue }: DetailFieldProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3.5">
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        <Icon aria-hidden="true" className="h-3.5 w-3.5 text-[#2563EB]" />
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm font-semibold text-[#101D35]">{value}</dd>
      {subvalue && <p className="mt-1 break-words text-[11px] text-slate-500">{subvalue}</p>}
    </div>
  );
}

function AshDataKindBadge({
  kind,
}: {
  kind: "observasi" | "prakiraan" | "potensi" | "kosong";
}) {
  const styles = {
    observasi: "border-blue-200 bg-blue-50 text-blue-800",
    prakiraan: "border-amber-200 bg-amber-50 text-amber-900",
    potensi: "border-slate-200 bg-slate-100 text-slate-700",
    kosong: "border-slate-200 bg-slate-50 text-slate-500",
  }[kind];

  const labels = {
    observasi: "Observasi",
    prakiraan: "Prakiraan / Advisory",
    potensi: "Konteks Potensi",
    kosong: "Belum Tersedia",
  }[kind];

  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${styles}`}>
      {labels}
    </span>
  );
}
