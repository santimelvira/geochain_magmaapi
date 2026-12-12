"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Layers } from "lucide-react";
import { MAGMA_ATTRIBUTION_SOURCE, VOLCANO_LEVEL_MAP } from "@/constants/attribution";
import { formatWibDate } from "@/utils/hazardDetail";
import type {
  DataAttribution,
  MagmaLocationAwareness,
  NormalizedHazardEvent,
} from "@/types";

interface HazardDetailMapProps {
  event: NormalizedHazardEvent;
  matchedVolcano?: NormalizedHazardEvent | null;
  recommendedRadiusKm: number | null;
  recommendedRadiusSource: string | null;
  krbData: MagmaLocationAwareness | null;
  krbAttribution: DataAttribution | null;
  administrativeRegion: string | null;
  feedAttribution: DataAttribution | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function getEventColor(
  event: NormalizedHazardEvent,
  matchedVolcano?: NormalizedHazardEvent | null
): string {
  const level = event.officialLevel ?? matchedVolcano?.officialLevel ?? null;
  if (event.category === "eruption") {
    return level ? (VOLCANO_LEVEL_MAP[level]?.color ?? "#dc2626") : "#dc2626";
  }
  if (event.category === "volcano") {
    return VOLCANO_LEVEL_MAP[level ?? 1]?.color ?? "#16a34a";
  }
  if (event.category === "earthquake") return "#7c3aed";
  if (event.category === "ground_movement") return "#b45309";
  return "#2563eb";
}

export default function HazardDetailMap({
  event,
  matchedVolcano = null,
  recommendedRadiusKm,
  recommendedRadiusSource,
  krbData,
  krbAttribution,
  administrativeRegion,
  feedAttribution,
}: HazardDetailMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pointLayerRef = useRef<L.LayerGroup | null>(null);
  const radiusLayerRef = useRef<L.LayerGroup | null>(null);
  const krbLayerRef = useRef<L.LayerGroup | null>(null);

  const [showPointLayer, setShowPointLayer] = useState(true);
  const [showRadiusLayer, setShowRadiusLayer] = useState(true);
  const [showKrbPointLayer, setShowKrbPointLayer] = useState(true);

  const hasValidCoords = isValidCoordinate(event.coordinate.lat, event.coordinate.lng);
  const hasRecommendedRadius =
    typeof recommendedRadiusKm === "number" &&
    Number.isFinite(recommendedRadiusKm) &&
    recommendedRadiusKm > 0;
  const hasKrbPoint = Boolean(krbData?.volcano || krbData?.volcano_advisory || administrativeRegion);

  const availableLayerCount =
    (hasValidCoords ? 1 : 0) + (hasRecommendedRadius ? 1 : 0) + (hasKrbPoint ? 1 : 0);

  const markerColor = useMemo(
    () => getEventColor(event, matchedVolcano),
    [event, matchedVolcano]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !hasValidCoords) return;

    const initialZoom = hasRecommendedRadius
      ? recommendedRadiusKm >= 7
        ? 11
        : 12
      : 11;

    const map = L.map(containerRef.current, {
      center: [event.coordinate.lat, event.coordinate.lng],
      zoom: initialZoom,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Hazard: MAGMA Indonesia, PVMBG',
      maxZoom: 18,
    }).addTo(map);

    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

    pointLayerRef.current = L.layerGroup().addTo(map);
    radiusLayerRef.current = L.layerGroup().addTo(map);
    krbLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      pointLayerRef.current = null;
      radiusLayerRef.current = null;
      krbLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasValidCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasValidCoords) return;
    const zoomLevel = hasRecommendedRadius
      ? recommendedRadiusKm >= 7
        ? 11
        : 12
      : 11;
    map.setView([event.coordinate.lat, event.coordinate.lng], zoomLevel);
  }, [
    event.coordinate.lat,
    event.coordinate.lng,
    hasRecommendedRadius,
    hasValidCoords,
    recommendedRadiusKm,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    const pointGroup = pointLayerRef.current;
    const radiusGroup = radiusLayerRef.current;
    const krbGroup = krbLayerRef.current;
    if (!map || !pointGroup || !radiusGroup || !krbGroup || !hasValidCoords) return;

    pointGroup.clearLayers();
    radiusGroup.clearLayers();
    krbGroup.clearLayers();

    const { lat, lng } = event.coordinate;

    if (showPointLayer) {
      const icon = L.divIcon({
        className: "",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:${markerColor};border:3px solid #ffffff;box-shadow:0 3px 10px rgba(16,29,53,0.38);display:flex;align-items:center;justify-content:center;color:#ffffff;font-weight:800;font-size:12px;">▲</div>`,
      });

      L.marker([lat, lng], { icon })
        .bindPopup(
          `<div style="min-width:220px">
            <div style="font-weight:700;font-size:13px;color:#101D35">${escapeHtml(event.title)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(
              administrativeRegion || event.region
            )}</div>
            <div style="margin-top:6px;font-size:11px"><strong>Status Resmi:</strong> ${escapeHtml(
              event.officialStatus
            )}</div>
            <div style="margin-top:3px;font-size:11px"><strong>Koordinat:</strong> ${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
            <div style="margin-top:5px;font-size:10px;color:#64748b">Sumber: ${MAGMA_ATTRIBUTION_SOURCE}</div>
          </div>`
        )
        .addTo(pointGroup);
    }

    if (showRadiusLayer && hasRecommendedRadius && recommendedRadiusKm !== null) {
      L.circle([lat, lng], {
        radius: recommendedRadiusKm * 1000,
        color: "#dc2626",
        weight: 2,
        dashArray: "6 4",
        fillColor: "#dc2626",
        fillOpacity: 0.08,
      })
        .bindPopup(
          `<div style="min-width:220px">
            <div style="font-weight:700;font-size:12px;color:#991b1b">Radius Rekomendasi Aktivitas (${recommendedRadiusKm} km)</div>
            <div style="font-size:11px;color:#334155;margin-top:4px">${escapeHtml(
              recommendedRadiusSource || "Zona rekomendasi resmi aktivitas gunung api PVMBG."
            )}</div>
            <div style="margin-top:5px;font-size:10px;color:#64748b">Catatan: Bukan radius sebaran abu vulkanik dan bukan poligon batas KRB.</div>
          </div>`
        )
        .addTo(radiusGroup);
    }

    if (showKrbPointLayer && hasKrbPoint) {
      L.circleMarker([lat, lng], {
        radius: 17,
        color: "#2563eb",
        weight: 2,
        dashArray: "3 3",
        fillColor: "#2563eb",
        fillOpacity: 0.06,
      })
        .bindPopup(
          `<div style="min-width:220px">
            <div style="font-weight:700;font-size:12px;color:#173B75">Konteks KRB Titik Koordinat</div>
            <div style="font-size:11px;color:#334155;margin-top:4px">
              <strong>Wilayah:</strong> ${escapeHtml(administrativeRegion || "Tidak tersedia")}<br/>
              <strong>KRB Gunung Api:</strong> ${escapeHtml(
                krbData?.volcano
                  ? `${krbData.volcano.namobj ?? "Teridentifikasi"}${
                      krbData.volcano.remark ? ` (${krbData.volcano.remark})` : ""
                    }`
                  : "Tidak teridentifikasi pada titik pusat"
              )}
            </div>
            <div style="margin-top:5px;font-size:10px;color:#64748b">Point-in-polygon resmi MAGMA (poligon KRB I/II/III belum tersedia di peta).</div>
          </div>`
        )
        .addTo(krbGroup);
    }
  }, [
    administrativeRegion,
    event,
    hasKrbPoint,
    hasRecommendedRadius,
    hasValidCoords,
    krbData,
    markerColor,
    recommendedRadiusKm,
    recommendedRadiusSource,
    showKrbPointLayer,
    showPointLayer,
    showRadiusLayer,
  ]);

  if (!hasValidCoords) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
        Koordinat kejadian tidak valid atau tidak tersedia untuk ditampilkan pada peta.
      </div>
    );
  }

  const feedUpdatedText = formatWibDate(event.publishedAt ?? feedAttribution?.fetchedAt);
  const krbUpdatedText = krbAttribution?.fetchedAt
    ? formatWibDate(krbAttribution.fetchedAt)
    : "Belum tersedia";

  return (
    <div className="space-y-4">
      {availableLayerCount > 1 && (
        <div
          role="group"
          aria-label="Kontrol layer peta kejadian"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-[#F5F7FB] px-3.5 py-2.5 text-xs"
        >
          <span className="inline-flex items-center gap-1.5 font-bold text-[#101D35]">
            <Layers aria-hidden="true" className="h-3.5 w-3.5 text-[#2563EB]" />
            Layer Peta:
          </span>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300">
            <input
              type="checkbox"
              checked={showPointLayer}
              onChange={(e) => setShowPointLayer(e.target.checked)}
              className="h-3.5 w-3.5 rounded"
            />
            Lokasi Gunung Api / Kejadian
          </label>

          {hasRecommendedRadius && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300">
              <input
                type="checkbox"
                checked={showRadiusLayer}
                onChange={(e) => setShowRadiusLayer(e.target.checked)}
                className="h-3.5 w-3.5 rounded"
              />
              Radius Rekomendasi Aktivitas ({recommendedRadiusKm} km)
            </label>
          )}

          {hasKrbPoint && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-blue-300">
              <input
                type="checkbox"
                checked={showKrbPointLayer}
                onChange={(e) => setShowKrbPointLayer(e.target.checked)}
                className="h-3.5 w-3.5 rounded"
              />
              Titik Konteks KRB &amp; Administratif
            </label>
          )}
        </div>
      )}

      <div className="relative h-[320px] overflow-hidden rounded-xl border border-slate-200 sm:h-[400px]">
        <div ref={containerRef} className="h-full w-full" />
      </div>

      {!hasRecommendedRadius && !hasKrbPoint && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600"
        >
          Layer dampak spasial (radius rekomendasi aktivitas, poligon KRB, maupun sebaran abu
          vulkanik) belum tersedia untuk kejadian ini. Peta hanya menampilkan titik lokasi resmi
          kejadian.
        </div>
      )}

      <div className="rounded-xl border border-blue-100 bg-[#F5F7FB] p-3.5">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[#101D35]">
          Legenda &amp; Metadata Layer Peta
        </h3>
        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
          <LegendRow
            swatch={
              <span
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-white text-[8px] font-bold text-white shadow-xs"
                style={{ backgroundColor: markerColor }}
                aria-hidden="true"
              >
                ▲
              </span>
            }
            name="Lokasi Gunung Api / Titik Kejadian"
            classification="Data Titik Resmi"
            classificationTone="blue"
            source={MAGMA_ATTRIBUTION_SOURCE}
            updatedAt={feedUpdatedText}
            detail={`Koordinat ${event.coordinate.lat.toFixed(5)}, ${event.coordinate.lng.toFixed(5)}${
              administrativeRegion ? ` · ${administrativeRegion}` : ""
            }`}
          />

          <LegendRow
            swatch={
              <span
                className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-dashed border-[#DC2626] bg-red-500/10"
                aria-hidden="true"
              />
            }
            name="Radius Rekomendasi Aktivitas"
            classification="Zona Rekomendasi Resmi"
            classificationTone={hasRecommendedRadius ? "red" : "muted"}
            source={MAGMA_ATTRIBUTION_SOURCE}
            updatedAt={feedUpdatedText}
            detail={
              hasRecommendedRadius
                ? `${recommendedRadiusKm} km — ${recommendedRadiusSource}. Bukan radius abu vulkanik.`
                : "Radius rekomendasi resmi belum tersedia pada payload kejadian ini."
            }
          />

          <LegendRow
            swatch={
              <span
                className="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-dashed border-[#2563EB] bg-blue-500/10"
                aria-hidden="true"
              />
            }
            name="Kawasan Rawan Bencana (KRB)"
            classification={hasKrbPoint ? "Point Lookup KRB Resmi" : "Belum Tersedia"}
            classificationTone={hasKrbPoint ? "blue" : "muted"}
            source="MAGMA Geospatial (my-location)"
            updatedAt={krbUpdatedText}
            detail={
              krbData?.volcano
                ? `Titik berada pada ${krbData.volcano.namobj ?? "zona KRB"}${
                    krbData.volcano.remark ? ` (${krbData.volcano.remark})` : ""
                  }. Poligon batas KRB I/II/III belum tersedia pada layer peta.`
                : "Poligon KRB I/II/III belum tersedia pada integrasi backend saat ini."
            }
          />

          <LegendRow
            swatch={
              <span
                className="inline-block h-4 w-4 shrink-0 rounded border border-dashed border-amber-500 bg-amber-400/15"
                aria-hidden="true"
              />
            }
            name="Sebaran Abu Vulkanik"
            classification="Belum Tersedia Secara Spasial"
            classificationTone="muted"
            source="MAGMA VONA / VEN (menunggu integrasi poligon)"
            updatedAt={feedUpdatedText}
            detail="Geometri/poligon sebaran abu tidak tersedia. GEOCHAIN tidak menggambar radius atau poligon abu berdasarkan asumsi."
          />
        </div>
      </div>
    </div>
  );
}

interface LegendRowProps {
  swatch: React.ReactNode;
  name: string;
  classification: string;
  classificationTone: "blue" | "red" | "muted";
  source: string;
  updatedAt: string;
  detail: string;
}

function LegendRow({
  swatch,
  name,
  classification,
  classificationTone,
  source,
  updatedAt,
  detail,
}: LegendRowProps) {
  const badgeClass =
    classificationTone === "red"
      ? "border-red-200 bg-red-50 text-red-800"
      : classificationTone === "blue"
        ? "border-blue-200 bg-blue-50 text-blue-800"
        : "border-slate-200 bg-slate-100 text-slate-600";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {swatch}
          <p className="text-xs font-bold text-[#101D35]">{name}</p>
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
          {classification}
        </span>
      </div>
      <p className="mt-1.5 text-[11px] leading-4 text-slate-600">{detail}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500">
        <span>Sumber: {source}</span>
        <span>Pembaruan: {updatedAt}</span>
      </div>
    </div>
  );
}
