import { getServerEnv } from "../config/env";
import { STUDY_AREA_PRESETS } from "../constants/attribution";
import { readCacheAsync, writeCacheAsync } from "../lib/cache/fileCache";
import { haversineDistanceKm } from "../lib/geo/spatial";
import type { FacilityCategory, OsmFacilitiesPayload, PublicFacility } from "../types";

const FALLBACK_FACILITIES: Record<string, PublicFacility[]> = {
  "lewotobi-florestimur-ntt": [
    {
      id: "fb-ntt-1",
      name: "RSUD dr. Hendrikus Fernandez Larantuka",
      category: "hospital",
      coordinate: { lat: -8.31571, lng: 123.01511 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-ntt-2",
      name: "Puskesmas Boru",
      category: "clinic",
      coordinate: { lat: -8.52631, lng: 122.70787 },
      address: "Wulanggitang, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-ntt-3",
      name: "Puskesmas Ile Bura",
      category: "clinic",
      coordinate: { lat: -8.5791, lng: 122.8324 },
      address: "Ile Bura, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-ntt-4",
      name: "Puskesmas Lewolaga",
      category: "clinic",
      coordinate: { lat: -8.4191, lng: 122.80818 },
      address: "Titehena, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-ntt-5",
      name: "Polres Flores Timur (Larantuka)",
      category: "police",
      coordinate: { lat: -8.33499, lng: 122.99432 },
      address: "Larantuka, Kabupaten Flores Timur, NTT",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
  ],
  "semeru-lumajang": [
    {
      id: "fb-semeru-1",
      name: "RSUD dr. Haryoto Lumajang",
      category: "hospital",
      coordinate: { lat: -8.1332, lng: 113.2248 },
      address: "Jl. Basuki Rahmat No. 5, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-2",
      name: "Puskesmas Candipuro",
      category: "clinic",
      coordinate: { lat: -8.1986, lng: 113.0472 },
      address: "Candipuro, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-3",
      name: "RSUD Pasirian",
      category: "hospital",
      coordinate: { lat: -8.2116, lng: 113.1128 },
      address: "Jl. Raya Pasirian, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-4",
      name: "Puskesmas Pronojiwo",
      category: "clinic",
      coordinate: { lat: -8.2131, lng: 112.9369 },
      address: "Pronojiwo, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-5",
      name: "Posko BPBD & SAR Kabupaten Lumajang",
      category: "fire_station",
      coordinate: { lat: -8.1355, lng: 113.2189 },
      address: "Jl. Veteran No. 76, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-semeru-6",
      name: "Pos Pemadam Kebakaran Lumajang",
      category: "fire_station",
      coordinate: { lat: -8.1342, lng: 113.2267 },
      address: "Tompokersan, Lumajang, Jawa Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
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
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-2",
      name: "RS Panti Nugroho Pakem",
      category: "hospital",
      coordinate: { lat: -7.6666, lng: 110.4158 },
      address: "Jl. Kaliurang KM 17, Pakem, Sleman",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-3",
      name: "Puskesmas Cangkringan",
      category: "clinic",
      coordinate: { lat: -7.6561, lng: 110.4614 },
      address: "Argomulyo, Cangkringan, Sleman",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-4",
      name: "Barak Pengungsian Glagaharjo",
      category: "shelter",
      coordinate: { lat: -7.6388, lng: 110.4712 },
      address: "Glagaharjo, Cangkringan, Sleman",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-merapi-5",
      name: "RSUD Muntilan Magelang",
      category: "hospital",
      coordinate: { lat: -7.5811, lng: 110.2899 },
      address: "Jl. Kartini No. 13, Muntilan, Magelang",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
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
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-bdg-2",
      name: "RSUD Lembang",
      category: "hospital",
      coordinate: { lat: -6.8147, lng: 107.6194 },
      address: "Jl. Raya Lembang No. 11, Bandung Barat",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-bdg-3",
      name: "Puskesmas Cikole Lembang",
      category: "clinic",
      coordinate: { lat: -6.7945, lng: 107.6512 },
      address: "Cikole, Lembang, Bandung Barat",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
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
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-marapi-2",
      name: "RSUD Padang Panjang",
      category: "hospital",
      coordinate: { lat: -0.4596, lng: 100.4158 },
      address: "Jl. Tabek Gadang, Padang Panjang",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-marapi-3",
      name: "Puskesmas Sungai Pua",
      category: "clinic",
      coordinate: { lat: -0.3552, lng: 100.4228 },
      address: "Sungai Pua, Kabupaten Agam",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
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
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-2",
      name: "RSUP Dr. M. Djamil Padang",
      category: "hospital",
      coordinate: { lat: -0.9434, lng: 100.3669 },
      address: "Jl. Perintis Kemerdekaan, Padang Timur",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-3",
      name: "Shelter Evakuasi Vertikal Tsunami Ulak Karang",
      category: "shelter",
      coordinate: { lat: -0.9132, lng: 100.3519 },
      address: "Ulak Karang, Padang Utara",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
    {
      id: "fb-padang-4",
      name: "Pos Pemadam & SAR Lubuk Kilangan",
      category: "fire_station",
      coordinate: { lat: -0.9531, lng: 100.4398 },
      address: "Lubuk Kilangan, Padang",
      source: "Data Sampel Area Studi",
      dataOrigin: "local_fallback",
      isVerifiedLocation: false,
      exposureLevel: "unknown",
    },
  ],
};

function mapOsmCategory(tags: Record<string, string> = {}): FacilityCategory {
  const lowerName = (tags.name ?? "").toLowerCase();
  if (
    tags.emergency === "disaster_response" ||
    tags.emergency === "mountain_rescue" ||
    lowerName.includes("basarnas") ||
    lowerName.includes("pos sar") ||
    lowerName.includes("bpbd")
  ) {
    return "fire_station";
  }
  if (tags.amenity === "hospital") return "hospital";
  if (tags.amenity === "clinic" || tags.healthcare) return "clinic";
  if (tags.amenity === "school" || tags.amenity === "university") return "school";
  if (tags.amenity === "fire_station") return "fire_station";
  if (tags.amenity === "police") return "police";
  return "shelter";
}

/**
 * Menghapus duplikasi fasilitas OSM (node & way dengan nama sama <= 400 m atau kategori sama <= 120 m),
 * dengan mempertahankan entri yang memiliki nama/alamat lebih lengkap.
 */
export function deduplicateFacilities(list: PublicFacility[]): PublicFacility[] {
  const deduped: PublicFacility[] = [];
  for (const item of list) {
    const normName = item.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const dupIndex = deduped.findIndex((existing) => {
      const existingName = existing.name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
      const sameName = existingName === normName;
      const distKm = haversineDistanceKm(existing.coordinate, item.coordinate);
      return (sameName && distKm <= 0.4) || (existing.category === item.category && distKm <= 0.12);
    });
    if (dupIndex === -1) {
      deduped.push(item);
    } else {
      const existing = deduped[dupIndex];
      const itemScore = item.name.length + (item.address ? 10 : 0);
      const existingScore = existing.name.length + (existing.address ? 10 : 0);
      if (itemScore > existingScore) {
        deduped[dupIndex] = item;
      }
    }
  }
  return deduped;
}

export async function getStudyAreaFacilities(studyAreaId: string): Promise<OsmFacilitiesPayload> {
  const preset =
    STUDY_AREA_PRESETS.find((p) => p.id === studyAreaId) ?? STUDY_AREA_PRESETS[0];
  const cacheKey = `osm_facilities_v2_${preset.id}`;
  const cached = await readCacheAsync<OsmFacilitiesPayload>(cacheKey);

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
  node["emergency"~"ambulance_station|disaster_response|mountain_rescue"](${south},${west},${north},${east});
  way["emergency"~"ambulance_station|disaster_response"](${south},${west},${north},${east});
);
out center 80;
`.trim();

  const overpassEndpoints = Array.from(
    new Set([env.overpassApiUrl, "https://overpass.kumi.systems/api/interpreter"])
  );

  interface OverpassResponse {
    elements?: Array<{
      id: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    }>;
  }

  try {
    let json: OverpassResponse | null = null;
    let lastError: Error | null = null;

    for (const endpoint of overpassEndpoints) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9_000);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "GEOCHAIN-MAGMA-Hackathon/0.2 (Emergency Decision Support)",
          },
          body: `data=${encodeURIComponent(overpassQuery)}`,
          signal: controller.signal,
          cache: "no-store",
        });
        clearTimeout(timer);
        if (!res.ok) {
          lastError = new Error(`Overpass HTTP ${res.status} (${endpoint})`);
          continue;
        }
        json = (await res.json()) as OverpassResponse;
        break;
      } catch (fetchErr) {
        clearTimeout(timer);
        lastError = fetchErr instanceof Error ? fetchErr : new Error("Overpass fetch error");
      }
    }

    if (!json) {
      throw lastError ?? new Error("Semua endpoint Overpass gagal merespons");
    }

    const rawParsed: PublicFacility[] = (json.elements ?? [])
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
          coordinate: { lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) },
          address: el.tags?.["addr:street"] || el.tags?.["addr:full"] || null,
          source: "OpenStreetMap (Overpass)" as const,
          dataOrigin: "osm_live" as const,
          isVerifiedLocation: false,
          exposureLevel: "unknown" as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const parsed = deduplicateFacilities(rawParsed).slice(0, 50);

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

    await writeCacheAsync(cacheKey, payload, 6 * 3600);
    return payload;
  } catch (err) {
    console.warn(
      `[geochain-backend] Overpass gagal untuk area ${preset.id}: ${
        err instanceof Error ? err.message : "unknown error"
      }`
    );

    if (cached.record && !cached.record.value.isFallback) {
      return cached.record.value;
    }

    const fallback: OsmFacilitiesPayload = {
      studyAreaId: preset.id,
      bbox: preset.bbox,
      facilities: FALLBACK_FACILITIES[preset.id] ?? FALLBACK_FACILITIES["semeru-lumajang"],
      fetchedAt: new Date().toISOString(),
      source: "Fallback Lokal (Overpass Tidak Tersedia)",
      isFallback: true,
    };
    await writeCacheAsync(cacheKey, fallback, 300);
    return fallback;
  }
}
