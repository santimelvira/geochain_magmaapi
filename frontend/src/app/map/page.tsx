"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Crosshair, Layers, Loader2 } from "lucide-react";
import { AttributionBanner } from "@/components/layout/AttributionBanner";
import { STUDY_AREA_PRESETS } from "@/constants/attribution";
import type {
  Coordinate,
  DataAttribution,
  HazardFeedPayload,
  MagmaLocationAwareness,
  OsmFacilitiesPayload,
  RoadConditionReport,
} from "@/types";

const GeoChainMap = dynamic(() => import("@/components/map/GeoChainMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[560px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      Memuat peta OpenStreetMap...
    </div>
  ),
});

export default function MapPage() {
  const [studyAreaId, setStudyAreaId] = useState(STUDY_AREA_PRESETS[0].id);
  const [feed, setFeed] = useState<HazardFeedPayload | null>(null);
  const [attribution, setAttribution] = useState<DataAttribution | null>(null);
  const [osm, setOsm] = useState<OsmFacilitiesPayload | null>(null);
  const [reports, setReports] = useState<RoadConditionReport[]>([]);

  const [showVolcanoes, setShowVolcanoes] = useState(true);
  const [showEvents, setShowEvents] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showReports, setShowReports] = useState(true);

  const [clickedCoord, setClickedCoord] = useState<Coordinate | null>(null);
  const [krbData, setKrbData] = useState<MagmaLocationAwareness | null>(null);
  const [krbLoading, setKrbLoading] = useState(false);

  const activePreset =
    STUDY_AREA_PRESETS.find((p) => p.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];

  useEffect(() => {
    async function load() {
      const [magmaRes, repRes] = await Promise.all([
        fetch("/api/magma", { cache: "no-store" }),
        fetch("/api/reports", { cache: "no-store" }),
      ]);
      const magmaJson = await magmaRes.json();
      if (magmaJson.success) {
        setFeed(magmaJson.data);
        setAttribution(magmaJson.attribution);
      }
      const repJson = await repRes.json();
      if (repJson.success) setReports(repJson.data);
    }
    load();
  }, []);

  useEffect(() => {
    async function loadOsm() {
      const res = await fetch(`/api/osm?studyAreaId=${encodeURIComponent(studyAreaId)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.success) setOsm(json.data);
    }
    loadOsm();
  }, [studyAreaId]);

  async function handleInspectLocation(coord: Coordinate) {
    setClickedCoord(coord);
    setKrbLoading(true);
    setKrbData(null);
    try {
      const res = await fetch(
        `/api/magma/location?lat=${coord.lat}&lng=${coord.lng}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (json.success) setKrbData(json.data);
    } finally {
      setKrbLoading(false);
    }
  }

  const visibleHazards = [
    ...(showVolcanoes ? feed?.volcanoes ?? [] : []),
    ...(showEvents
      ? [
          ...(feed?.eruptions ?? []),
          ...(feed?.earthquakes ?? []),
          ...(feed?.groundMovements ?? []),
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Peta GIS Terpadu &amp; Cek Zona KRB Resmi PVMBG
          </h1>
          <p className="text-xs text-slate-600">
            Klik titik mana pun pada peta untuk memeriksa zona Kawasan Rawan Bencana (KRB) resmi
            melalui Geospatial API MAGMA Indonesia.
          </p>
        </div>

        <select
          value={studyAreaId}
          onChange={(e) => setStudyAreaId(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
        >
          {STUDY_AREA_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <AttributionBanner attribution={attribution} compact />

      <div className="grid gap-4 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <GeoChainMap
            center={activePreset.center}
            zoom={activePreset.zoom}
            hazards={visibleHazards}
            facilities={showFacilities ? osm?.facilities ?? [] : []}
            reports={showReports ? reports : []}
            onMapClick={handleInspectLocation}
            heightClass="h-[560px]"
          />
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <Layers className="h-4 w-4 text-blue-600" /> Kontrol Layer Peta
            </h2>
            <div className="mt-3 space-y-2 text-xs text-slate-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showVolcanoes}
                  onChange={(e) => setShowVolcanoes(e.target.checked)}
                />
                Gunung Api Aktif (MAGMA)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showEvents}
                  onChange={(e) => setShowEvents(e.target.checked)}
                />
                Letusan, Gempa &amp; Gerakan Tanah
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showFacilities}
                  onChange={(e) => setShowFacilities(e.target.checked)}
                />
                Fasilitas Vital ({osm?.facilities.length ?? 0})
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showReports}
                  onChange={(e) => setShowReports(e.target.checked)}
                />
                Laporan Kondisi Jalan ({reports.length})
              </label>
            </div>
            {osm && (
              <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                Sumber fasilitas: <strong>{osm.source}</strong>
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
              <Crosshair className="h-4 w-4 text-red-600" /> Inspeksi KRB Resmi (Klik Peta)
            </h2>
            {!clickedCoord ? (
              <p className="mt-2 text-xs text-slate-500">
                Klik lokasi pada peta untuk memeriksa status KRB Gunung Api, Gerakan Tanah, Gempa
                Bumi, dan Tsunami langsung dari API MAGMA.
              </p>
            ) : (
              <div className="mt-2 space-y-2 text-xs">
                <div className="rounded bg-slate-100 px-2.5 py-1.5 font-mono text-[11px]">
                  {clickedCoord.lat}, {clickedCoord.lng}
                </div>
                {krbLoading && (
                  <div className="flex items-center gap-2 text-slate-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Mengecek poligon KRB MAGMA...
                  </div>
                )}
                {krbData && (
                  <div className="space-y-1.5">
                    <div>
                      <span className="text-slate-500">Wilayah:</span>{" "}
                      <strong>
                        {krbData.kab_kota || "-"}, {krbData.provinsi || "-"}
                      </strong>
                    </div>
                    <div className="rounded border border-slate-100 bg-slate-50 p-2">
                      <div className="font-semibold">KRB Gunung Api:</div>
                      <div>
                        {krbData.volcano
                          ? `${krbData.volcano.namobj ?? "Terdeteksi"} — ${krbData.volcano.remark ?? ""}`
                          : "Tidak berada di zona KRB gunung api"}
                      </div>
                    </div>
                    <div className="rounded border border-slate-100 bg-slate-50 p-2">
                      <div className="font-semibold">Kerentanan Gerakan Tanah:</div>
                      <div>{krbData.ground_movement?.unsur || "Tidak tercatat / Rendah"}</div>
                    </div>
                    <div className="rounded border border-slate-100 bg-slate-50 p-2">
                      <div className="font-semibold">KRB Gempa Bumi:</div>
                      <div>{krbData.earthquake?.kelas || "Tidak tercatat"}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
