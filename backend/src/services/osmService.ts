import { getServerEnv } from "../config/env";
import { STUDY_AREA_PRESETS } from "../constants/attribution";
import { readCache, writeCache } from "../lib/cache/fileCache";
import { haversineDistanceKm } from "../lib/geo/spatial";
import type { FacilityCategory, OsmFacilitiesPayload, PublicFacility } from "../types";

const FALLBACK_FACILITIES: Record<string, PublicFacility[]> = {
  "lewotobi-florestimur-ntt": [
    {
      id: "osm-way-481191701",
      name: "RSUD dr. Hendrikus Fernandez Larantuka",
      category: "hospital",
      coordinate: { lat: -8.31571, lng: 123.01511 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-11491686640",
      name: "Puskesmas Boru",
      category: "clinic",
      coordinate: { lat: -8.52631, lng: 122.70787 },
      address: "Wulanggitang, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-11491697130",
      name: "Puskesmas Ile Bura",
      category: "clinic",
      coordinate: { lat: -8.5791, lng: 122.8324 },
      address: "Ile Bura, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-11491686744",
      name: "Puskesmas Lewolaga",
      category: "clinic",
      coordinate: { lat: -8.4191, lng: 122.80818 },
      address: "Titehena, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-11491627862",
      name: "Puskesmas Lato",
      category: "clinic",
      coordinate: { lat: -8.36938, lng: 122.75818 },
      address: "Titehena, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-13985107501",
      name: "Puskesmas Nagi",
      category: "clinic",
      coordinate: { lat: -8.33065, lng: 122.99582 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-4741260416",
      name: "Polres Flores Timur (Larantuka)",
      category: "police",
      coordinate: { lat: -8.33499, lng: 122.99432 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "osm-node-4741288448",
      name: "Kodim Larantuka",
      category: "police",
      coordinate: { lat: -8.34205, lng: 122.98634 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
  "merapi-diy-jateng": [
    {
      id: "fb-merapi-1",
      name: "RSUD Sleman",
      category: "hospital",
      coordinate: { lat: -7.6869, lng: 110.3418 },
      address: "Jl. Bhayangkara No. 48, Murangan, Sleman",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-2",
      name: "RS Panti Nugroho Pakem",
      category: "hospital",
      coordinate: { lat: -7.6666, lng: 110.4158 },
      address: "Jl. Kaliurang KM 17, Pakem, Sleman",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-3",
      name: "Puskesmas Cangkringan",
      category: "clinic",
      coordinate: { lat: -7.6561, lng: 110.4614 },
      address: "Argomulyo, Cangkringan, Sleman",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-4",
      name: "Barak Pengungsian Glagaharjo",
      category: "shelter",
      coordinate: { lat: -7.6388, lng: 110.4712 },
      address: "Glagaharjo, Cangkringan, Sleman",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-5",
      name: "RSUD Muntilan Magelang",
      category: "hospital",
      coordinate: { lat: -7.5811, lng: 110.2899 },
      address: "Jl. Kartini No. 13, Muntilan, Magelang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
  "semeru-lumajang": [
    {
      id: "fb-semeru-1",
      name: "RSUD dr. Haryoto Lumajang",
      category: "hospital",
      coordinate: { lat: -8.1332, lng: 113.2248 },
      address: "Jl. Basuki Rahmat No. 5, Lumajang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-2",
      name: "Puskesmas Candipuro",
      category: "clinic",
      coordinate: { lat: -8.1986, lng: 113.0472 },
      address: "Candipuro, Lumajang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-3",
      name: "RSUD Pasirian",
      category: "hospital",
      coordinate: { lat: -8.2116, lng: 113.1128 },
      address: "Jl. Raya Pasirian, Lumajang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-4",
      name: "Puskesmas Pronojiwo",
      category: "clinic",
      coordinate: { lat: -8.2131, lng: 112.9369 },
      address: "Pronojiwo, Lumajang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
  "bandung-raya": [
    {
      id: "fb-bdg-1",
      name: "RSUP Dr. Hasan Sadikin Bandung",
      category: "hospital",
      coordinate: { lat: -6.8979, lng: 107.5988 },
      address: "Jl. Pasteur No. 38, Bandung",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-bdg-2",
      name: "RSUD Lembang",
      category: "hospital",
      coordinate: { lat: -6.8147, lng: 107.6194 },
      address: "Jl. Raya Lembang No. 11, Bandung Barat",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-bdg-3",
      name: "Puskesmas Cikole Lembang",
      category: "clinic",
      coordinate: { lat: -6.7945, lng: 107.6512 },
      address: "Cikole, Lembang, Bandung Barat",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
  "marapi-sumbar": [
    {
      id: "fb-marapi-1",
      name: "RSUD Dr. Achmad Mochtar Bukittinggi",
      category: "hospital",
      coordinate: { lat: -0.3008, lng: 100.3717 },
      address: "Jl. Dr. Abdul Rivai No. 1, Bukittinggi",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-marapi-2",
      name: "RSUD Padang Panjang",
      category: "hospital",
      coordinate: { lat: -0.4596, lng: 100.4158 },
      address: "Jl. Tabek Gadang, Padang Panjang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-marapi-3",
      name: "Puskesmas Sungai Pua",
      category: "clinic",
      coordinate: { lat: -0.3552, lng: 100.4228 },
      address: "Sungai Pua, Kabupaten Agam",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
  "padang-tsunami-longsor": [
    {
      id: "fb-padang-1",
      name: "RSUD dr. Rasidin Padang (Zona Aman Tsunami By Pass)",
      category: "hospital",
      coordinate: { lat: -0.8977, lng: 100.3982 },
      address: "Jl. Air Paku, Sungai Sapih, Kuranji, Padang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-2",
      name: "RSUP Dr. M. Djamil Padang",
      category: "hospital",
      coordinate: { lat: -0.9434, lng: 100.3669 },
      address: "Jl. Perintis Kemerdekaan, Padang Timur",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-3",
      name: "Shelter Evakuasi Vertikal Tsunami Ulak Karang",
      category: "shelter",
      coordinate: { lat: -0.9132, lng: 100.3519 },
      address: "Ulak Karang, Padang Utara",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-4",
      name: "Pos Pemadam & SAR Lubuk Kilangan (Akses Sitinjau Lauik)",
      category: "fire_station",
      coordinate: { lat: -0.9531, lng: 100.4398 },
      address: "Lubuk Kilangan, Padang",
      source: "Data Sampel Area Studi",
      exposureLevel: "unknown",
    },
  ],
};

function mapOsmCategory(tags: Record<string, string> = {}): FacilityCategory {
  if (tags.amenity === "hospital") return "hospital";
  if (tags.amenity === "clinic" || tags.healthcare) return "clinic";
  if (tags.amenity === "school" || tags.amenity === "university") return "school";
  if (tags.amenity === "fire_station") return "fire_station";
  if (tags.amenity === "police") return "police";
  return "shelter";
}

export function deduplicateFacilities(
  items: PublicFacility[],
  radiusKm = 0.06
): PublicFacility[] {
  const unique: PublicFacility[] = [];
  for (const item of items) {
    const existingIdx = unique.findIndex(
      (u) =>
        u.category === item.category &&
        haversineDistanceKm(u.coordinate, item.coordinate) <= radiusKm
    );
    if (existingIdx === -1) {
      unique.push(item);
    } else if (item.name.length > unique[existingIdx].name.length) {
      // Pertahankan nama yang lebih lengkap ketika node & way OSM merujuk gedung yang sama
      unique[existingIdx] = item;
    }
  }
  return unique;
}

export async function getStudyAreaFacilities(studyAreaId: string): Promise<OsmFacilitiesPayload> {
  const preset =
    STUDY_AREA_PRESETS.find((p) => p.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];
  const cacheKey = `osm_facilities_${preset.id}`;
  const cached = readCache<OsmFacilitiesPayload>(cacheKey);

  if (cached.record && !cached.isExpired) {
    return cached.record.value;
  }

  const env = getServerEnv();
  const { south, west, north, east } = preset.bbox;
  const overpassQuery = `
[out:json][timeout:12];
(
  node["amenity"~"hospital|clinic|fire_station|police|shelter|community_centre"](${south},${west},${north},${east});
  way["amenity"~"hospital|clinic|fire_station|police"](${south},${west},${north},${east});
  node["emergency"~"ambulance_station|assembly_point"](${south},${west},${north},${east});
);
out center 70;
`.trim();

  const overpassUrls = Array.from(
    new Set([env.overpassApiUrl, "https://overpass.kumi.systems/api/interpreter"])
  );

  try {
    let json: {
      elements?: Array<{
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    } | null = null;
    let lastError = "Overpass tidak merespons";

    for (const url of overpassUrls) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9_000);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "GEOCHAIN-MAGMA-Hackathon/0.1 (Emergency Decision Support)",
          },
          body: `data=${encodeURIComponent(overpassQuery)}`,
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) {
          lastError = `Overpass HTTP ${res.status} (${url})`;
          continue;
        }
        const text = await res.text();
        if (!text.trim().startsWith("{")) {
          lastError = `Overpass non-JSON response (${url})`;
          continue;
        }
        json = JSON.parse(text) as {
          elements?: Array<{
            id: number;
            lat?: number;
            lon?: number;
            center?: { lat: number; lon: number };
            tags?: Record<string, string>;
          }>;
        };
        break;
      } catch (err) {
        lastError = err instanceof Error ? err.message : "unknown error";
      } finally {
        clearTimeout(timer);
      }
    }

    if (!json) {
      throw new Error(lastError);
    }

    const parsed: PublicFacility[] = deduplicateFacilities(
      (json.elements ?? [])
        .map((el) => {
          const lat = el.lat ?? el.center?.lat;
          const lng = el.lon ?? el.center?.lon;
          const name = el.tags?.name?.trim();
          if (!lat || !lng || !name) return null;
          return {
            id: `osm-${el.id}`,
            osmId: String(el.id),
            name,
            category: mapOsmCategory(el.tags),
            coordinate: { lat, lng },
            address: el.tags?.["addr:street"] || el.tags?.["addr:full"] || null,
            source: "OpenStreetMap (Overpass)" as const,
            exposureLevel: "unknown" as const,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
    ).slice(0, 50);

    if (parsed.length === 0) {
      throw new Error("Overpass returned 0 named facilities");
    }

    const payload: OsmFacilitiesPayload = {
      studyAreaId: preset.id,
      bbox: preset.bbox,
      facilities: parsed,
      fetchedAt: new Date().toISOString(),
      source: "OpenStreetMap (Overpass)",
      isFallback: false,
    };

    writeCache(cacheKey, payload, 6 * 3600); // Cache 6 jam
    return payload;
  } catch (err) {
    console.warn(
      `[geochain-backend] Overpass gagal untuk area ${preset.id}: ${
        err instanceof Error ? err.message : "unknown error"
      }`
    );

    // Jika tersedia cache Overpass asli sebelumnya, pertahankan daripada menimpa dengan data sampel
    if (cached.record && !cached.record.value.isFallback) {
      return cached.record.value;
    }

    const fallback: OsmFacilitiesPayload = {
      studyAreaId: preset.id,
      bbox: preset.bbox,
      facilities: FALLBACK_FACILITIES[preset.id] ?? FALLBACK_FACILITIES["merapi-diy-jateng"],
      fetchedAt: new Date().toISOString(),
      source: "Fallback Lokal (Overpass Tidak Tersedia)",
      isFallback: true,
    };
    writeCache(cacheKey, fallback, 300);
    return fallback;
  }
}
