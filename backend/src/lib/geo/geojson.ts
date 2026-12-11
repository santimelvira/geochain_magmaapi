import * as turf from "@turf/turf";
import type {
  NormalizedHazardEvent,
  PublicFacility,
  RoadConditionReport,
} from "../../types";
import {
  buildSectorPolygon,
  isEligibleForRouteAvoidance,
  isValidIndonesiaCoordinate,
  parseMagmaRecommendationGeometry,
} from "./spatial";

export interface GeoJsonFeature<G = unknown, P = Record<string, unknown>> {
  type: "Feature";
  id?: string;
  geometry: G;
  properties: P;
}

export interface GeoJsonFeatureCollection<F = GeoJsonFeature> {
  type: "FeatureCollection";
  metadata: {
    generatedAt: string;
    crs: "EPSG:4326";
    note: string;
  };
  features: F[];
}

/**
 * Mengonversi kejadian geologi resmi MAGMA beserta indikasi radius/sektor rekomendasi
 * menjadi GeoJSON FeatureCollection standar RFC 7946 ([lng, lat]).
 */
export function buildHazardsGeoJson(hazards: NormalizedHazardEvent[]): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = [];

  for (const h of hazards) {
    if (!isValidIndonesiaCoordinate(h.coordinate)) continue;

    features.push({
      type: "Feature",
      id: h.id,
      geometry: {
        type: "Point",
        coordinates: [h.coordinate.lng, h.coordinate.lat],
      },
      properties: {
        featureKind: "hazard_point",
        category: h.category,
        title: h.title,
        region: h.region,
        officialStatus: h.officialStatus,
        officialLevel: h.officialLevel,
        publishedAt: h.publishedAt,
        source: "MAGMA Indonesia, PVMBG",
      },
    });

    // Tambahkan geometri poligon sektor arah indikatif jika disebut dalam rekomendasi resmi
    const recGeom = parseMagmaRecommendationGeometry(h.officialRecommendation);
    recGeom.sectors.forEach((sec, idx) => {
      const poly = buildSectorPolygon(h.coordinate, sec);
      features.push({
        type: "Feature",
        id: `${h.id}-sector-${idx + 1}`,
        geometry: poly.geometry,
        properties: {
          featureKind: "advisory_sector_indicative",
          parentHazardId: h.id,
          title: `Indikasi Sektor ${sec.directionLabel} (${sec.distanceKm} km) — ${h.title}`,
          direction: sec.directionLabel,
          distanceKm: sec.distanceKm,
          disclaimer:
            "Representasi spasial indikatif dari teks rekomendasi resmi; bukan pengganti peta KRB resmi PVMBG.",
        },
      });
    });
  }

  return {
    type: "FeatureCollection",
    metadata: {
      generatedAt: new Date().toISOString(),
      crs: "EPSG:4326",
      note: "Sumber status kejadian: MAGMA Indonesia, PVMBG. Bukan kanal peringatan resmi.",
    },
    features,
  };
}

/**
 * Mengonversi daftar fasilitas publik beserta hasil evaluasi proksimitas menjadi GeoJSON FeatureCollection.
 */
export function buildFacilitiesGeoJson(facilities: PublicFacility[]): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = facilities
    .filter((f) => isValidIndonesiaCoordinate(f.coordinate))
    .map((f) => ({
      type: "Feature",
      id: f.id,
      geometry: {
        type: "Point",
        coordinates: [f.coordinate.lng, f.coordinate.lat],
      },
      properties: {
        featureKind: "public_facility",
        name: f.name,
        category: f.category,
        exposureLevel: f.exposureLevel,
        nearestHazardKm: f.nearestHazardKm ?? null,
        nearestHazardTitle: f.nearestHazardTitle ?? null,
        source: f.source,
      },
    }));

  return {
    type: "FeatureCollection",
    metadata: {
      generatedAt: new Date().toISOString(),
      crs: "EPSG:4326",
      note: "Fasilitas publik (OpenStreetMap) dengan indikasi proksimitas terhadap kejadian aktif.",
    },
    features,
  };
}

/**
 * Mengonversi laporan kondisi jalan menjadi GeoJSON (titik laporan + poligon penutupan untuk Verified).
 */
export function buildRoadReportsGeoJson(
  reports: RoadConditionReport[],
  nowMs = Date.now()
): GeoJsonFeatureCollection {
  const features: GeoJsonFeature[] = [];

  for (const r of reports) {
    if (!isValidIndonesiaCoordinate(r.coordinate)) continue;
    const activeForAvoidance = isEligibleForRouteAvoidance(r, nowMs);

    features.push({
      type: "Feature",
      id: r.id,
      geometry: {
        type: "Point",
        coordinates: [r.coordinate.lng, r.coordinate.lat],
      },
      properties: {
        featureKind: "road_report_point",
        roadName: r.roadName,
        category: r.category,
        severity: r.severity,
        status: r.status,
        affectedRadiusM: r.affectedRadiusM,
        activeForRouteAvoidance: activeForAvoidance,
        reportedAt: r.reportedAt,
        expiresAt: r.expiresAt,
        agency: r.reportedBy.agency,
      },
    });

    if (activeForAvoidance) {
      const poly = turf.circle(
        [r.coordinate.lng, r.coordinate.lat],
        Math.max(r.affectedRadiusM, 50) / 1000,
        { steps: 16, units: "kilometers" }
      );
      features.push({
        type: "Feature",
        id: `${r.id}-avoid-zone`,
        geometry: poly.geometry,
        properties: {
          featureKind: "verified_closure_polygon",
          parentReportId: r.id,
          roadName: r.roadName,
          status: r.status,
        },
      });
    }
  }

  return {
    type: "FeatureCollection",
    metadata: {
      generatedAt: new Date().toISOString(),
      crs: "EPSG:4326",
      note: "Hanya laporan berstatus Verified dan belum kedaluwarsa yang membentuk poligon penghindaran rute.",
    },
    features,
  };
}
