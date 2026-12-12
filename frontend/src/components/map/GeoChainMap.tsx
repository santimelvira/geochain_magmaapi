"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { VOLCANO_LEVEL_MAP } from "@/constants/attribution";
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

function approxDistKm(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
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
  onClickRef.current = onMapClick;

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

    const eruptions = hazards.filter((x) => x.category === "eruption");
    const quakes = hazards.filter((x) => x.category === "earthquake" || x.category === "tsunami");

    // 1. Kejadian geologi resmi MAGMA + tooltip & popup lengkap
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

      let extraVolcanoHtml = "";
      if (h.category === "volcano") {
        const latestVen = eruptions.find(
          (e) =>
            (h.metadata.volcanoCode && e.metadata.volcanoCode === h.metadata.volcanoCode) ||
            approxDistKm(e.coordinate, h.coordinate) <= 8
        );
        const nearbyQuakes = quakes
          .map((q) => ({ q, d: approxDistKm(q.coordinate, h.coordinate) }))
          .filter((item) => item.d <= 120)
          .sort((a, b) => a.d - b.d);

        const elevText =
          h.metadata.elevationM !== null && h.metadata.elevationM !== undefined
            ? `${h.metadata.elevationM} mdpl`
            : "-";
        const venText = latestVen
          ? `${escapeHtml(latestVen.title)} (${escapeHtml(latestVen.publishedAt || "-")})`
          : "Tidak ada laporan letusan VEN terbaru pada halaman aktif.";
        const quakeText =
          nearbyQuakes.length > 0
            ? `${nearbyQuakes.length} gempa tektonik dalam 120 km (terdekat ~${nearbyQuakes[0].d.toFixed(1)} km: ${escapeHtml(nearbyQuakes[0].q.officialStatus)})`
            : "Tidak ada gempa tektonik signifikan terdekat pada feed aktif.";

        extraVolcanoHtml = `
          <div style="margin-top:6px;padding-top:6px;border-top:1px solid #e2e8f0;font-size:11px;color:#334155">
            <div><strong>Elevasi:</strong> ${elevText}${h.metadata.hasVona ? " · VONA Aktif" : ""}</div>
            <div style="margin-top:3px"><strong>Aktivitas Letusan (VEN):</strong> ${venText}</div>
            <div style="margin-top:3px"><strong>Gempa Tektonik Sekitar:</strong> ${quakeText}</div>
            <div style="margin-top:3px;color:#64748b"><strong>Gempa Vulkanik &amp; Deformasi:</strong> Mengacu pada laporan evaluasi resmi PVMBG (tidak tersedia detail seismik mentah pada endpoint publik ini).</div>
          </div>`;
      }

      const marker = L.circleMarker([h.coordinate.lat, h.coordinate.lng], {
        radius,
        color: "#ffffff",
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      marker.bindTooltip(`${h.title} (${h.officialStatus})`, {
        direction: "top",
        offset: [0, -8],
      });

      marker
        .bindPopup(
          `<div style="min-width:240px;max-width:300px">
            <div style="font-weight:700;font-size:13px;color:#101d35">${escapeHtml(h.title)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px">${escapeHtml(h.region)}</div>
            <div style="margin-top:6px;font-size:12px"><strong>Status Resmi:</strong> ${escapeHtml(
              h.officialStatus
            )}</div>
            <div style="margin-top:4px;font-size:11px;color:#334155">${escapeHtml(
              h.summary.slice(0, 180)
            )}</div>
            ${extraVolcanoHtml}
            <div style="margin-top:6px;padding-top:4px;border-top:1px solid #f1f5f9;font-size:10px;color:#64748b">
              Pembaruan: ${escapeHtml(h.publishedAt || "-")} · Sumber: MAGMA Indonesia, PVMBG
            </div>
          </div>`
        )
        .addTo(group);

      // Radius pembatasan aktivitas PVMBG dengan keterangan eksplisit (bukan lingkaran tanpa penjelasan)
      if (
        (h.category === "volcano" && (h.officialLevel ?? 1) >= 2) ||
        h.category === "eruption"
      ) {
        const radKm = h.metadata.recommendedRadiusKm ?? 5;
        const intersectingReports = reports.filter(
          (r) =>
            r.status !== "Rejected" &&
            r.status !== "Expired" &&
            approxDistKm(r.coordinate, h.coordinate) <= radKm + 2
        );

        const zonePopup = `<div style="min-width:230px;font-size:11px;color:#334155">
          <div style="font-weight:700;color:#101d35;font-size:12px">Radius Rekomendasi Pembatasan Aktivitas (±${radKm} km)</div>
          <div style="margin-top:3px"><strong>Gunung Api:</strong> ${escapeHtml(h.title)} (${escapeHtml(h.officialStatus)})</div>
          <div style="margin-top:4px"><strong>Fungsi Zona:</strong> Batas indikatif radius rekomendasi pembatasan aktivitas masyarakat dari puncak.</div>
          <div style="margin-top:4px;color:#92400e"><strong>Penting:</strong> Lingkaran ini <strong>bukan</strong> batas poligon KRB I/II/III resmi maupun batas sebaran abu vulkanik. Klik titik di peta untuk cek poligon KRB resmi PVMBG.</div>
          <div style="margin-top:4px"><strong>Laporan Jalan di Sekitar Zona:</strong> ${
            intersectingReports.length > 0
              ? intersectingReports.map((r) => escapeHtml(r.roadName)).join(", ")
              : "Tidak ada laporan jalan tercatat di radius ini."
          }</div>
        </div>`;

        L.circle([h.coordinate.lat, h.coordinate.lng], {
          radius: radKm * 1000,
          color,
          weight: 1.5,
          dashArray: "6 4",
          fillColor: color,
          fillOpacity: 0.08,
        })
          .bindTooltip(`Radius Rekomendasi PVMBG ±${radKm} km (${h.title})`)
          .bindPopup(zonePopup)
          .addTo(group);
      }
    }

    // 2. Fasilitas publik OSM dengan transparansi asal data (OSM Live vs Fallback Sampel)
    for (const f of facilities) {
      const fColor =
        f.exposureLevel === "high_proximity"
          ? "#dc2626"
          : f.exposureLevel === "watch"
            ? "#d97706"
            : "#0284c7";
      const isFallback = f.dataOrigin === "local_fallback" || f.source !== "OpenStreetMap (Overpass)";

      L.circleMarker([f.coordinate.lat, f.coordinate.lng], {
        radius: 6,
        color: "#ffffff",
        weight: 1.8,
        fillColor: fColor,
        fillOpacity: 0.9,
      })
        .bindTooltip(f.name, { direction: "top", offset: [0, -6] })
        .bindPopup(
          `<div style="min-width:210px">
            <div style="font-weight:700;font-size:12px;color:#101d35">${escapeHtml(f.name)}</div>
            <div style="font-size:11px;color:#475569">Kategori: ${escapeHtml(f.category)}</div>
            <div style="font-size:11px;margin-top:4px">Proksimitas Bahaya: <strong>${escapeHtml(
              f.exposureLevel
            )}</strong>${
              f.nearestHazardKm !== null && f.nearestHazardKm !== undefined
                ? ` (~${f.nearestHazardKm} km)`
                : ""
            }</div>
            <div style="font-size:10px;margin-top:5px;padding:3px 6px;border-radius:4px;background:${
              isFallback ? "#fef3c7" : "#eef4fc"
            };color:${isFallback ? "#92400e" : "#173b75"}">
              ${
                isFallback
                  ? "Data Sampel Fallback (Belum Terverifikasi Lapangan)"
                  : "Sumber: OpenStreetMap Live (Overpass)"
              }
            </div>
          </div>`
        )
        .addTo(group);
    }

    // 3. Rute GeoRoute (hingga 3 alternatif sekaligus) + titik warning otomatis DEM
    const orderedRoutes = [...routes].sort((a, b) => {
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

      L.polyline(latLngs, {
        color: isDamaged ? "#fecaca" : "#ffffff",
        weight: isFastest ? 10 : 8,
        opacity: 0.92,
      }).addTo(group);

      const strokeColor = isFastest ? "#059669" : isDamaged ? "#dc2626" : "#2563eb";
      const dashPattern = isFastest ? undefined : isDamaged ? "4 8" : "12 7";
      const statusBadge = isFastest
        ? '<span style="background:#d1fae5;color:#065f46;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">DIREKOMENDASIKAN</span>'
        : isDamaged
          ? '<span style="background:#fee2e2;color:#991b1b;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">JALUR TERDAMPAK KERUSAKAN</span>'
          : '<span style="background:#dbeafe;color:#1e40af;padding:1px 6px;border-radius:4px;font-weight:700;font-size:10px">ALTERNATIF</span>';

      L.polyline(latLngs, {
        color: strokeColor,
        weight: isFastest ? 6 : 4.5,
        opacity: 0.98,
        dashArray: dashPattern,
        lineCap: "round",
      })
        .bindPopup(
          `<div style="min-width:220px;font-size:12px">
            <div>${statusBadge}</div>
            <div style="font-weight:700;margin-top:5px;color:#101d35">${escapeHtml(rt.label)}</div>
            <div style="margin-top:3px;color:#334155">Jarak: <strong>${rt.distanceKm} km</strong> · Estimasi: <strong>~${rt.durationMin} menit</strong></div>
            ${
              rt.terrainProfile?.available
                ? `<div style="margin-top:3px;font-size:11px;color:#334155">DEM: ${rt.terrainProfile.minElevationM}-${rt.terrainProfile.maxElevationM} mdpl · Maks lereng ${rt.terrainProfile.maxSlopePct}%</div>`
                : ""
            }
            <div style="margin-top:4px;font-size:11px;color:#475569">${escapeHtml(
              rt.recommendationReason || rt.advisorySummary
            )}</div>
          </div>`
        )
        .addTo(group);

      // Titik warning otomatis DEM (lereng curam/tebing)
      if (rt.terrainProfile?.available && rt.terrainProfile.steepPoints.length > 0) {
        for (const sp of rt.terrainProfile.steepPoints) {
          const isVerySteep = sp.classification === "sangat_curam";
          L.marker([sp.lat, sp.lng], {
            icon: makeBadgeIcon("Δ", isVerySteep ? "#ea580c" : "#d97706"),
          })
            .bindTooltip(`Warning Otomatis DEM: Lereng ${sp.slopePct}%`)
            .bindPopup(
              `<div style="min-width:210px;font-size:11px">
                <div style="font-weight:700;color:#9a3412">WARNING OTOMATIS DEM (POTENSI LONGSOR)</div>
                <div style="margin-top:3px">Kemiringan lereng: <strong>${sp.slopePct}%</strong> (${
                  isVerySteep ? "Sangat Curam / Tebing" : "Curam"
                })</div>
                <div>Elevasi: <strong>${sp.elevationM} mdpl</strong></div>
                <div style="margin-top:4px;color:#475569">Indikasi potensi dampak berdasarkan Open-Meteo Copernicus DEM, bukan bukti kerusakan aktual.</div>
              </div>`
            )
            .addTo(group);
        }
      }
    }

    // 4. Laporan kondisi jalan (Verified vs Pending)
    for (const rep of reports) {
      if (rep.status === "Rejected" || rep.status === "Expired") continue;
      const isVerified = rep.status === "Verified";
      const rColor = isVerified ? "#dc2626" : "#d97706";

      const popupHtml = `<div style="min-width:215px">
        <div style="font-size:10px;font-weight:700;color:${rColor};text-transform:uppercase">
          ${isVerified ? "KERUSAKAN / PENUTUPAN TERKONFIRMASI (VERIFIED)" : `LAPORAN AWAL (${escapeHtml(rep.status)})`}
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
        .bindPopup("<strong>Titik A: Posko / Asal Armada</strong>")
        .addTo(group);
    }

    if (selectedDestination) {
      L.marker([selectedDestination.lat, selectedDestination.lng], {
        icon: makeBadgeIcon("B", "#1d4ed8"),
      })
        .bindPopup("<strong>Titik B: Tujuan Evakuasi / Distribusi</strong>")
        .addTo(group);
    }

    if (allRouteLatLngs.length >= 2) {
      map.fitBounds(L.latLngBounds(allRouteLatLngs), { padding: [36, 36] });
    }
  }, [hazards, facilities, reports, routes, selectedOrigin, selectedDestination]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-slate-200 shadow-xs ${heightClass}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {showRouteLegend && (
        <div className="pointer-events-auto absolute bottom-3 left-3 z-20 max-w-[265px] rounded-lg border border-slate-200 bg-white/95 p-2.5 text-[11px] text-slate-700 shadow-md backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setLegendExpanded(!legendExpanded)}
            className="flex w-full items-center justify-between font-bold text-[#101D35]"
          >
            <span>Legenda Rute &amp; Warning</span>
            <span className="text-[10px] text-slate-500">{legendExpanded ? "Tutup" : "Buka"}</span>
          </button>

          {legendExpanded && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-6 rounded bg-emerald-600" />
                <span className="font-medium text-emerald-900">Rute Direkomendasikan</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-6 border-t-[3px] border-dashed border-blue-600" />
                <span>Rute Alternatif Lain</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-6 border-t-[3px] border-dotted border-red-600" />
                <span className="font-medium text-red-800">Jalur Kerusakan Terkonfirmasi</span>
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-orange-600 text-[9px] font-bold text-white">
                  Δ
                </span>
                <span>Warning Otomatis Lereng (DEM)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white">
                  ✕
                </span>
                <span>Kerusakan Terkonfirmasi (Verified)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-600 text-[9px] font-bold text-white">
                  !
                </span>
                <span>Laporan Awal (Pending)</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
