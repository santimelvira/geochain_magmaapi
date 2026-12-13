"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { VOLCANO_LEVEL_MAP } from "@/constants/attribution";
import { isScenarioReport } from "@/utils/reportData";
import type {
  Coordinate,
  NormalizedHazardEvent,
  PublicFacility,
  RoadConditionReport,
  RouteCandidate,
} from "@/types";

interface GeoChainMapProps {
  center: Coordinate;
  zoom?: number;
  hazards?: NormalizedHazardEvent[];
  facilities?: PublicFacility[];
  reports?: RoadConditionReport[];
  routes?: RouteCandidate[];
  selectedRouteId?: string | null;
  selectedOrigin?: Coordinate | null;
  selectedDestination?: Coordinate | null;
  onMapClick?: (coord: Coordinate) => void;
  heightClass?: string;
  showRouteLegend?: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function approxDistanceKm(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function makeBadgeIcon(label: string, bgHex: string, borderHex = "#ffffff") {
  return L.divIcon({
    className: "",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${bgHex};border:2px solid ${borderHex};color:#ffffff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(15,23,42,0.35);">${label}</div>`,
  });
}

export default function GeoChainMap({
  center,
  zoom = 10,
  hazards = [],
  facilities = [],
  reports = [],
  routes = [],
  selectedRouteId = null,
  selectedOrigin,
  selectedDestination,
  onMapClick,
  heightClass = "h-[520px]",
  showRouteLegend = true,
}: GeoChainMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const onClickRef = useRef(onMapClick);
  const [legendExpanded, setLegendExpanded] = useState(true);

  useEffect(() => {
    onClickRef.current = onMapClick;
  }, [onMapClick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Hazard: MAGMA Indonesia, PVMBG',
      maxZoom: 18,
    }).addTo(map);

    map.on("click", (e: L.LeafletMouseEvent) => {
      if (onClickRef.current) {
        onClickRef.current({
          lat: Number(e.latlng.lat.toFixed(5)),
          lng: Number(e.latlng.lng.toFixed(5)),
        });
      }
    });

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && routes.length === 0) {
      mapRef.current.setView([center.lat, center.lng], zoom);
    }
  }, [center.lat, center.lng, zoom, routes.length]);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;
    group.clearLayers();

    // 1. Kejadian geologi resmi MAGMA
    for (const h of hazards) {
      let color = "#2563eb";
      let radius = 7;

      if (h.category === "volcano") {
        color = VOLCANO_LEVEL_MAP[h.officialLevel ?? 1]?.color ?? "#16a34a";
        radius = (h.officialLevel ?? 1) >= 3 ? 10 : 7;
      } else if (h.category === "eruption") {
        color = "#dc2626";
        radius = 10;
      } else if (h.category === "tsunami") {
        color = "#0891b2";
        radius = 11;
      } else if (h.category === "earthquake") {
        color = "#7c3aed";
        radius = 9;
      } else if (h.category === "ground_movement") {
        color = "#b45309";
        radius = 8;
      }

      const nearbyQuakes =
        h.category === "volcano" || h.category === "eruption"
          ? hazards.filter(
              (other) =>
                (other.category === "earthquake" || other.category === "tsunami") &&
                approxDistanceKm(h.coordinate, other.coordinate) <= 150
            )
          : [];
      const nearbyLandslides =
        h.category === "volcano" || h.category === "eruption"
          ? hazards.filter(
              (other) =>
                other.category === "ground_movement" &&
                approxDistanceKm(h.coordinate, other.coordinate) <= 150
            )
          : [];

      const latestQuakeSnippet =
        nearbyQuakes.length > 0 && nearbyQuakes[0].metadata.magnitude
          ? ` (terbaru M ${nearbyQuakes[0].metadata.magnitude})`
          : "";
      const elevSnippet =
        h.metadata.elevationM !== null && h.metadata.elevationM !== undefined
          ? `<br/>Elevasi puncak: <strong>${h.metadata.elevationM} mdpl</strong>`
          : "";
      const updatedSnippet = h.publishedAt
        ? `<div style="margin-top:4px;font-size:10px;color:#64748b">Pembaruan: ${escapeHtml(
            new Date(h.publishedAt).toLocaleString("id-ID", {
              dateStyle: "medium",
              timeStyle: "short",
            })
          )}</div>`
        : "";

      const nearbyContextHtml =
        h.category === "volcano" || h.category === "eruption"
          ? `<div style="margin-top:6px;padding:5px 7px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;font-size:10.5px;color:#334155">
              <strong>Aktivitas Geologi Sekitar (&le;150 km):</strong><br/>
              Gempa bumi tercatat: <strong>${nearbyQuakes.length}</strong>${escapeHtml(latestQuakeSnippet)}<br/>
              Gerakan tanah / deformasi: <strong>${nearbyLandslides.length}</strong>${elevSnippet}
              ${
                h.metadata.recommendedRadiusKm
                  ? `<br/>Radius rekomendasi PVMBG: <strong>${h.metadata.recommendedRadiusKm} km</strong>`
                  : ""
              }
            </div>`
          : "";

      L.circleMarker([h.coordinate.lat, h.coordinate.lng], {
        radius,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      })
        .bindTooltip(
          `${escapeHtml(h.title)} · ${escapeHtml(h.officialStatus)} (${escapeHtml(h.region)})`,
          { direction: "top", offset: [0, -6] }
        )
        .bindPopup(
          `<div style="min-width:235px">
            <div style="font-weight:700;font-size:13px">${escapeHtml(h.title)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(h.region)}</div>
            <div style="margin-top:6px;font-size:12px"><strong>Status Resmi:</strong> ${escapeHtml(
              h.officialStatus
            )}</div>
            <div style="margin-top:4px;font-size:11px;color:#334155">${escapeHtml(
              h.summary.slice(0, 180)
            )}</div>
            ${nearbyContextHtml}
            ${updatedSnippet}
            <div style="margin-top:4px;font-size:10px;color:#64748b">Sumber: MAGMA Indonesia, PVMBG</div>
          </div>`
        )
        .addTo(group);

      if (
        (h.category === "volcano" && (h.officialLevel ?? 1) >= 2) ||
        h.category === "eruption"
      ) {
        const radKm = h.metadata.recommendedRadiusKm ?? ((h.officialLevel ?? 2) >= 4 ? 7 : (h.officialLevel ?? 2) >= 3 ? 5 : 3);
        const recText = h.officialRecommendation
          ? `<div style="margin-top:4px;font-size:10.5px;color:#334155"><em>"${escapeHtml(
              h.officialRecommendation.slice(0, 170)
            )}"</em></div>`
          : "";
        L.circle([h.coordinate.lat, h.coordinate.lng], {
          radius: radKm * 1000,
          color,
          weight: 1.5,
          dashArray: "6 4",
          fillColor: color,
          fillOpacity: 0.08,
        })
          .bindTooltip(
            `Radius Rekomendasi PVMBG ${escapeHtml(h.title)}: ${radKm} km (${escapeHtml(
              h.officialStatus
            )})`,
            { sticky: true }
          )
          .bindPopup(
            `<div style="min-width:230px;font-size:11.5px">
              <div style="font-weight:700;color:${color}">Radius Rekomendasi PVMBG · ${radKm} km</div>
              <div style="font-weight:600;margin-top:2px">${escapeHtml(h.title)} (${escapeHtml(
                h.officialStatus
              )})</div>
              <div style="margin-top:4px;color:#334155">
                Lingkaran ini menandakan <strong>zona larangan / pembatasan aktivitas resmi PVMBG</strong> sejauh ${radKm} km dari kawah/puncak (bukan lingkaran aliran magma dan bukan peta sebaran abu).
              </div>
              ${recText}
              <div style="margin-top:5px;font-size:10px;color:#64748b">
                Catatan: Kedekatan jalan dengan radius ini bukan bukti jalan rusak/tertutup otomatis. Klik titik pada peta untuk memeriksa KRB I/II/III resmi PVMBG.
              </div>
            </div>`
          )
          .addTo(group);
      } else if (h.category === "ground_movement") {
        const gmRadKm = h.metadata.recommendedRadiusKm ?? 4;
        L.circle([h.coordinate.lat, h.coordinate.lng], {
          radius: gmRadKm * 1000,
          color: "#b45309",
          weight: 1.3,
          dashArray: "4 4",
          fillColor: "#b45309",
          fillOpacity: 0.07,
        })
          .bindTooltip(`Zona Kewaspadaan Gerakan Tanah / Longsor (~${gmRadKm} km)`, { sticky: true })
          .bindPopup(
            `<div style="min-width:220px;font-size:11.5px">
              <div style="font-weight:700;color:#b45309">Zona Kewaspadaan Gerakan Tanah (~${gmRadKm} km)</div>
              <div style="margin-top:4px;color:#334155">
                Indikasi koridor rawan tanah longsor di sekitar lereng/tebing. Waspadai potensi hambatan akses, namun konfirmasi penutupan tetap memerlukan laporan lapangan.
              </div>
            </div>`
          )
          .addTo(group);
      }
    }

    // 2. Fasilitas publik OSM
    for (const f of facilities) {
      const fColor =
        f.exposureLevel === "high_proximity"
          ? "#dc2626"
          : f.exposureLevel === "watch"
            ? "#d97706"
            : "#0284c7";

      L.circleMarker([f.coordinate.lat, f.coordinate.lng], {
        radius: 6,
        color: "#ffffff",
        weight: 1.8,
        fillColor: fColor,
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<div style="min-width:190px">
            <div style="font-weight:700;font-size:12px">${escapeHtml(f.name)}</div>
            <div style="font-size:11px;color:#475569">Kategori: ${escapeHtml(f.category)}</div>
            <div style="font-size:11px;margin-top:4px">Proksimitas Bahaya: <strong>${escapeHtml(
              f.exposureLevel
            )}</strong>${
            f.nearestHazardKm !== null && f.nearestHazardKm !== undefined
              ? ` (~${f.nearestHazardKm} km)`
              : ""
          }</div>
            <div style="font-size:10px;color:#64748b;margin-top:4px">Sumber: ${escapeHtml(
              f.source
            )}</div>
          </div>`
        )
        .addTo(group);
    }

    // 3. Rute GeoRoute — render jalur rusak/alternatif lebih dulu, lalu rute tercepat / rute terpilih di paling atas!
    const orderedRoutes = [...routes].sort((a, b) => {
      if (selectedRouteId) {
        if (a.id === selectedRouteId) return 1;
        if (b.id === selectedRouteId) return -1;
      }
      const rank = (s: RouteCandidate["routeStatus"]) =>
        s === "affected_damaged" ? 0 : s === "alternative_clear" ? 1 : 2;
      return rank(a.routeStatus) - rank(b.routeStatus);
    });

    const allRouteLatLngs: [number, number][] = [];

    for (const rt of orderedRoutes) {
      const latLngs: [number, number][] = rt.geometry.map(([lng, lat]) => [lat, lng]);
      if (latLngs.length < 2) continue;
      allRouteLatLngs.push(...latLngs);

      const isFastest = rt.routeStatus === "recommended_fastest";
      const isDamaged = rt.routeStatus === "affected_damaged";
      const isSelected = Boolean(selectedRouteId && rt.id === selectedRouteId);
      const isDimmed = Boolean(selectedRouteId && rt.id !== selectedRouteId && !isDamaged);

      // Casing putih/gelap/merah muda di bawah garis utama agar sangat kontras di atas jalan OSM
      L.polyline(latLngs, {
        color: isSelected ? "#0f172a" : isDamaged ? "#fecaca" : "#ffffff",
        weight: isSelected ? 12 : isFastest ? 10 : 8,
        opacity: isDimmed ? 0.55 : 0.94,
      }).addTo(group);

      const strokeColor = isFastest ? "#059669" : isDamaged ? "#dc2626" : "#2563eb";
      const dashPattern = isFastest ? undefined : isDamaged ? "4 8" : "12 7";
      const statusBadge = isFastest
        ? '<span style="background:#d1fae5;color:#065f46;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">TERCEPAT &amp; BEBAS HAMBATAN</span>'
        : isDamaged
          ? '<span style="background:#fee2e2;color:#991b1b;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">JALUR RUSAK / TERBLOKIR — HINDARI</span>'
          : '<span style="background:#dbeafe;color:#1e40af;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">RUTE ALTERNATIF CADANGAN</span>';

      L.polyline(latLngs, {
        color: strokeColor,
        weight: isSelected ? 7.5 : isFastest ? 6 : 4.5,
        opacity: isDimmed ? 0.6 : 1,
        dashArray: dashPattern,
        lineCap: "round",
      })
        .bindPopup(
          `<div style="min-width:210px;font-size:12px">
            <div>${statusBadge}</div>
            <div style="font-weight:700;margin-top:5px">${escapeHtml(rt.label)}</div>
            <div style="margin-top:3px;color:#334155">Jarak: <strong>${rt.distanceKm} km</strong> · Estimasi: <strong>~${rt.durationMin} menit</strong></div>
            <div style="margin-top:4px;font-size:11px;color:#475569">${escapeHtml(
              rt.advisorySummary
            )}</div>
          </div>`
        )
        .addTo(group);
    }

    // 4. Laporan kondisi jalan (Verified = merah silang X tegas, Pending = kuning tanda seru !)
    for (const rep of reports) {
      if (rep.status === "Rejected" || rep.status === "Expired") continue;
      const isVerified = rep.status === "Verified";
      const isScenario = isScenarioReport(rep);
      const rColor = isVerified ? "#dc2626" : "#d97706";

      const popupHtml = `<div style="min-width:215px">
        ${
          isScenario
            ? '<div style="display:inline-block;margin-bottom:5px;border:1px solid #fcd34d;border-radius:9999px;background:#fffbeb;padding:2px 8px;color:#78350f;font-size:9px;font-weight:700;letter-spacing:.04em;text-transform:uppercase">DATA SKENARIO / SIMULASI</div>'
            : ""
        }
        <div style="font-size:10px;font-weight:700;color:${rColor};text-transform:uppercase">
          ${
            isScenario
              ? `STATUS SKENARIO: ${escapeHtml(rep.status)}`
              : isVerified
                ? "PENUTUPAN / JALAN RUSAK TERVERIFIKASI"
                : `LAPORAN JALAN (${escapeHtml(rep.status)})`
          }
        </div>
        <div style="font-weight:700;font-size:12px;margin-top:2px">${escapeHtml(rep.roadName)}</div>
        <div style="font-size:11px;margin-top:4px;color:#334155">${escapeHtml(rep.description)}</div>
        <div style="font-size:10px;color:#64748b;margin-top:5px">Pelapor: ${escapeHtml(
          rep.reportedBy.agency
        )} · Radius ~${rep.affectedRadiusM} m</div>
      </div>`;

      L.circle([rep.coordinate.lat, rep.coordinate.lng], {
        radius: rep.affectedRadiusM,
        color: rColor,
        weight: isVerified ? 2.5 : 2,
        dashArray: isVerified ? undefined : "5 5",
        fillColor: rColor,
        fillOpacity: isVerified ? 0.28 : 0.14,
      })
        .bindPopup(popupHtml)
        .addTo(group);

      L.marker([rep.coordinate.lat, rep.coordinate.lng], {
        icon: makeBadgeIcon(isVerified ? "✕" : "!", rColor),
      })
        .bindPopup(popupHtml)
        .addTo(group);
    }

    // 5. Pin Titik Asal (A) & Titik Tujuan (B)
    if (selectedOrigin) {
      L.marker([selectedOrigin.lat, selectedOrigin.lng], {
        icon: makeBadgeIcon("A", "#047857"),
      })
        .bindPopup("<strong>Titik A — Posko / Asal Armada</strong>")
        .addTo(group);
    }

    if (selectedDestination) {
      L.marker([selectedDestination.lat, selectedDestination.lng], {
        icon: makeBadgeIcon("B", "#1d4ed8"),
      })
        .bindPopup("<strong>Titik B — Tujuan Evakuasi / Distribusi</strong>")
        .addTo(group);
    }

    if (allRouteLatLngs.length >= 2) {
      map.fitBounds(L.latLngBounds(allRouteLatLngs), { padding: [36, 36] });
    }
  }, [hazards, facilities, reports, routes, selectedRouteId, selectedOrigin, selectedDestination]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 shadow-xs ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {showRouteLegend && (
        <div className="pointer-events-auto absolute bottom-3 left-3 z-20 max-w-[255px] rounded-lg border border-slate-200 bg-white/95 p-2.5 text-[11px] text-slate-700 shadow-md backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setLegendExpanded(!legendExpanded)}
            className="flex w-full items-center justify-between font-bold text-slate-900"
          >
            <span>Legenda Rute &amp; Kondisi Jalan</span>
            <span className="text-[10px] text-slate-500">{legendExpanded ? "Tutup" : "Buka"}</span>
          </button>

          {legendExpanded && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-6 rounded bg-emerald-600" />
                <span className="font-medium text-emerald-900">Rute Tercepat (Direkomendasikan)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-6 border-t-[3px] border-dashed border-blue-600" />
                <span>Rute Alternatif Cadangan</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-6 border-t-[3px] border-dotted border-red-600" />
                <span className="font-medium text-red-800">Jalur Rusak / Terblokir (Hindari)</span>
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                  ✕
                </span>
                <span>Jalan Rusak / Tutup (Verified)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-[9px] font-bold text-white">
                  !
                </span>
                <span>Laporan Jalan (Pending)</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
