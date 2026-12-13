import { getServerEnv } from "../config/env";
import {
  MAGMA_ATTRIBUTION_SOURCE,
  MAGMA_DISCLAIMER,
  MAGMA_OFFICIAL_URL,
  VOLCANO_LEVEL_MAP,
} from "../constants/attribution";
import { deleteCacheAsync, readCacheAsync, writeCacheAsync } from "../lib/cache/fileCache";
import {
  detectOfficialTsunamiPotential,
  parseLandslideVulnerabilityLevel,
  parseRecommendedRadiusKm,
} from "../lib/geo/spatial";
import type {
  DataAttribution,
  HazardFeedPayload,
  MagmaEarthquakeRaw,
  MagmaGroundMovementRaw,
  MagmaLocationAwareness,
  MagmaVenRaw,
  MagmaVolcanoRaw,
  MagmaVolcanoStatusGroup,
  NormalizedHazardEvent,
} from "../types";

interface StoredMagmaToken {
  token: string;
  expiredAt: string;
  daysRemaining: number;
}

const TOKEN_CACHE_KEY = "magma_bearer_token";
const FEED_CACHE_KEY = "magma_hazard_feed_v3";
const MAGMA_REQUEST_TIMEOUT_MS = 10_000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = MAGMA_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(`Permintaan ke API MAGMA melebihi batas waktu (${Math.round(timeoutMs / 1000)} detik).`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Mutex untuk mencegah login & refresh feed ganda paralel (menjaga batas rate-limit MAGMA)
const globalForMagma = globalThis as unknown as {
  __magmaLoginPromise?: Promise<string>;
  __magmaFeedPromise?: Promise<{ data: HazardFeedPayload; attribution: DataAttribution }>;
  __magmaPartialStaleFetchedAt?: string;
};

function stripHtml(input: unknown): string {
  if (!input) return "";
  if (Array.isArray(input)) {
    return input.map((item) => stripHtml(item)).filter(Boolean).join(" ");
  }
  if (typeof input === "object") {
    return Object.values(input as Record<string, unknown>)
      .map((v) => stripHtml(v))
      .filter(Boolean)
      .join(" ");
  }
  if (typeof input !== "string") return String(input);
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function toNumber(v: number | string | null | undefined): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const parsed = Number(v.replace(",", ".").trim());
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Mengambil Bearer token MAGMA dari cache persisten (.cache/magma_bearer_token.json).
 * Hanya memanggil POST /api/login/stakeholder jika belum ada token valid.
 */
async function getMagmaBearerToken(): Promise<string> {
  const cached = await readCacheAsync<StoredMagmaToken>(TOKEN_CACHE_KEY);
  if (cached.record && !cached.isExpired && cached.record.value.token) {
    return cached.record.value.token;
  }

  if (globalForMagma.__magmaLoginPromise) {
    return globalForMagma.__magmaLoginPromise;
  }

  const loginTask = (async () => {
    const env = getServerEnv();
    if (!env.magmaAppId || !env.magmaSecretKey) {
      throw new Error("Kredensial MAGMA_APP_ID / MAGMA_SECRET_KEY belum dikonfigurasi di server.");
    }

    const loginUrl = new URL(`${env.magmaBaseUrl}/api/login/stakeholder`);
    loginUrl.searchParams.set("app_id", env.magmaAppId);
    loginUrl.searchParams.set("secret_key", env.magmaSecretKey);

    const res = await fetchWithTimeout(loginUrl.toString(), {
      method: "POST",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (res.status === 429) {
      const retryAfter = res.headers.get("Retry-After") || "3600";
      throw new Error(
        `Batas login API MAGMA tercapai (429). Tunggu ${retryAfter} detik atau gunakan token tersimpan.`
      );
    }

    if (!res.ok) {
      throw new Error(`Autentikasi API MAGMA gagal (HTTP ${res.status}).`);
    }

    const body = (await res.json()) as {
      token?: string;
      expired_at?: string;
      days_remaining?: number;
    };

    if (!body.token) {
      throw new Error("Respons login API MAGMA tidak menyertakan bearer token.");
    }

function parseMagmaExpiryMs(expiredAt: string): number | null {
  const trimmed = expiredAt.trim();
  if (!trimmed) return null;
  const candidate = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? `${trimmed}T23:59:59Z`
    : trimmed.includes(" ") && !trimmed.includes("T")
      ? trimmed.replace(" ", "T")
      : trimmed;
  const ms = new Date(candidate).getTime();
  return Number.isFinite(ms) ? ms : null;
}
    // Simpan token hingga 12 jam (atau lebih pendek jika expired_at lebih dekat)
    let ttlSeconds = 12 * 3600;
    if (body.expired_at) {
      const expEpoch = parseMagmaExpiryMs(body.expired_at);
      if (expEpoch !== null) {
        const expMs = expEpoch - Date.now();
        if (expMs > 60_000) {
          ttlSeconds = Math.min(ttlSeconds, Math.floor(expMs / 1000));
        }
      }
    }

    await writeCacheAsync<StoredMagmaToken>(
      TOKEN_CACHE_KEY,
      {
        token: body.token,
        expiredAt: body.expired_at || "",
        daysRemaining: body.days_remaining ?? 0,
      },
      ttlSeconds
    );

    return body.token;
  })();

  globalForMagma.__magmaLoginPromise = loginTask;
  try {
    return await loginTask;
  } finally {
    globalForMagma.__magmaLoginPromise = undefined;
  }
}

async function fetchMagmaAuthJson<T>(endpointPath: string, allowTokenRetry = true): Promise<T> {
  const env = getServerEnv();
  const token = await getMagmaBearerToken();
  const res = await fetchWithTimeout(`${env.magmaBaseUrl}${endpointPath}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (res.status === 401 && allowTokenRetry) {
    console.warn(`[geochain-backend] Token MAGMA ditolak (401) pada ${endpointPath}; menyegarkan token...`);
    await deleteCacheAsync(TOKEN_CACHE_KEY);
    return fetchMagmaAuthJson<T>(endpointPath, false);
  }

  if (!res.ok) {
    throw new Error(`Permintaan ke ${endpointPath} gagal (HTTP ${res.status}).`);
  }

  return (await res.json()) as T;
}

function normalizeVolcanoes(rows: MagmaVolcanoRaw[]): NormalizedHazardEvent[] {
  return rows
    .filter((v) => Number.isFinite(v.ga_lat_gapi) && Number.isFinite(v.ga_lon_gapi))
    .map((v) => {
      const levelInfo = VOLCANO_LEVEL_MAP[v.ga_status] ?? {
        label: `Level ${v.ga_status}`,
      };
      return {
        id: `volcano-${v.ga_code}`,
        category: "volcano",
        title: `Gunung ${v.ga_nama_gapi}`,
        region: `${v.ga_kab_gapi}, ${v.ga_prov_gapi}`,
        coordinate: { lat: v.ga_lat_gapi, lng: v.ga_lon_gapi },
        officialStatus: levelInfo.label,
        officialLevel: v.ga_status,
        publishedAt: v.since?.date || null,
        summary: `Gunung api aktif di ${v.ga_kab_gapi}, ${v.ga_prov_gapi} (elevasi ${v.ga_elev_gapi} mdpl). Status resmi: ${levelInfo.label}.`,
        officialRecommendation: null,
        sourceUrl: `${MAGMA_OFFICIAL_URL}/v1/gunung-api/tingkat-aktivitas`,
        metadata: {
          volcanoCode: v.ga_code,
          elevationM: v.ga_elev_gapi,
          hasVona: Boolean(v.has_vona),
          recommendedRadiusKm: v.ga_status >= 4 ? 7 : v.ga_status === 3 ? 5 : v.ga_status === 2 ? 3 : null,
        },
      };
    });
}

function normalizeEruptions(rows: MagmaVenRaw[]): NormalizedHazardEvent[] {
  return rows
    .filter((e) => Number.isFinite(e.latitude) && Number.isFinite(e.longitude))
    .map((e) => ({
      id: `ven-${e.id}`,
      category: "eruption",
      title: `Letusan G. ${e.nama_gunung_api}`,
      region: `${e.nama_gunung_api} (${e.code_ga})`,
      coordinate: { lat: e.latitude, lng: e.longitude },
      officialStatus: e.tingkat_aktivitas || "Laporan Letusan Resmi",
      officialLevel: null,
      publishedAt: e.iso_datetime || e.local_datetime || null,
      summary: stripHtml(e.deskripsi) || `Kejadian letusan tercatat pada ${e.local_datetime ?? ""} ${e.time_zone ?? ""}.`,
      officialRecommendation: stripHtml(e.rekomendasi) || null,
      sourceUrl: `${MAGMA_OFFICIAL_URL}/v1/gunung-api/informasi-letusan`,
      metadata: {
        volcanoCode: e.code_ga,
        elevationM: e.elevation ?? null,
        recommendedRadiusKm: parseRecommendedRadiusKm(e.rekomendasi),
      },
    }));
}

function normalizeEarthquakes(rows: MagmaEarthquakeRaw[]): NormalizedHazardEvent[] {
  const out: NormalizedHazardEvent[] = [];
  for (const eq of rows) {
    const lat = toNumber(eq.latitude);
    const lng = toNumber(eq.longitude);
    if (lat === null || lng === null) continue;
    const mag = toNumber(eq.magnitude);
    const depth = toNumber(eq.kedalaman);
    const hasTsunami = detectOfficialTsunamiPotential(eq.berpotensi_tsunami);
    const magLabel = mag !== null ? `Magnitudo M ${mag}` : "Kajian Gempa Bumi";
    out.push({
      id: `eq-${eq.id}`,
      category: hasTsunami ? "tsunami" : "earthquake",
      title: eq.judul || "Kajian Gempa Bumi & Tsunami",
      region: eq.kota_terdekat || eq.lokasi || "Indonesia",
      coordinate: { lat, lng },
      officialStatus: hasTsunami ? `${magLabel} · Berpotensi Tsunami` : magLabel,
      officialLevel: null,
      publishedAt: eq.local_datetime || eq.date || null,
      summary: stripHtml(eq.deskripsi).slice(0, 360),
      officialRecommendation: stripHtml(eq.rekomendasi) || null,
      sourceUrl: eq.url || `${MAGMA_OFFICIAL_URL}/v1/gempabumi`,
      metadata: {
        magnitude: mag,
        depthKm: depth,
        hasTsunamiPotential: hasTsunami,
        tsunamiPotential:
          eq.berpotensi_tsunami === null || eq.berpotensi_tsunami === undefined
            ? null
            : hasTsunami
              ? "Berpotensi Tsunami"
              : "Tidak Berpotensi Tsunami",
      },
    });
  }
  return out;
}

function normalizeGroundMovements(rows: MagmaGroundMovementRaw[]): NormalizedHazardEvent[] {
  const out: NormalizedHazardEvent[] = [];
  for (const gm of rows) {
    const lat = toNumber(gm.latitude);
    const lng = toNumber(gm.longitude);
    if (lat === null || lng === null) continue;
    const regionParts = [gm.kecamatan, gm.kabupaten_kota, gm.provinsi].filter(Boolean);
    const vulnText = stripHtml(gm.kerentanan);
    const landslideLevel = parseLandslideVulnerabilityLevel(vulnText);
    const levelSuffix =
      landslideLevel === "tinggi"
        ? " (Kerentanan Tinggi)"
        : landslideLevel === "menengah"
          ? " (Kerentanan Menengah)"
          : landslideLevel === "rendah"
            ? " (Kerentanan Rendah)"
            : "";
    out.push({
      id: `gm-${gm.id}`,
      category: "ground_movement",
      title: gm.judul || "Tanggapan Gerakan Tanah / Longsor",
      region: regionParts.join(", ") || "Indonesia",
      coordinate: { lat, lng },
      officialStatus: `Gerakan Tanah / Longsor${levelSuffix}`,
      officialLevel: null,
      publishedAt: gm.iso_datetime || gm.local_datetime || gm.updated_at || null,
      summary: stripHtml(gm.deskripsi).slice(0, 360),
      officialRecommendation: stripHtml(gm.rekomendasi) || null,
      sourceUrl: gm.url || `${MAGMA_OFFICIAL_URL}/v1/gerakan-tanah`,
      metadata: {
        vulnerability: vulnText.slice(0, 220) || null,
        landslideLevel,
      },
    });
  }
  return out;
}

function buildAttribution(
  fetchedAt: string,
  expiresAt: string,
  isFromCache: boolean,
  isStale: boolean,
  publishedAt: string | null
): DataAttribution {
  return {
    source: MAGMA_ATTRIBUTION_SOURCE,
    officialPortalUrl: MAGMA_OFFICIAL_URL,
    disclaimer: MAGMA_DISCLAIMER,
    publishedAt,
    fetchedAt,
    expiresAt,
    isFromCache,
    isStale,
  };
}

/**
 * Mengambil seluruh feed kebencanaan MAGMA secara paralel dengan server-side cache
 * agar tetap patuh pada rate-limit (60 req/menit, 5.000 req/hari) dan Bagian 3 & 8 PDF.
 */
export async function getMagmaHazardFeed(): Promise<{
  data: HazardFeedPayload;
  attribution: DataAttribution;
}> {
  const env = getServerEnv();
  const cached = await readCacheAsync<HazardFeedPayload>(FEED_CACHE_KEY);

  if (cached.record && !cached.isExpired) {
    const latestPub = cached.record.value.eruptions[0]?.publishedAt || cached.record.fetchedAt;
    const isPartialStale =
      Boolean(cached.record.value.failedFeeds?.length) &&
      globalForMagma.__magmaPartialStaleFetchedAt === cached.record.fetchedAt;
    return {
      data: cached.record.value,
      attribution: buildAttribution(
        cached.record.fetchedAt,
        cached.record.expiresAt,
        true,
        isPartialStale,
        latestPub
      ),
    };
  }

  if (globalForMagma.__magmaFeedPromise) {
    return globalForMagma.__magmaFeedPromise;
  }

  const feedTask = (async () => {
    try {
      const results = await Promise.allSettled([
        fetchMagmaAuthJson<MagmaVolcanoRaw[]>("/api/v2/volcano/list"),
      fetchMagmaAuthJson<{ latest?: MagmaVolcanoStatusGroup[] }>("/api/v2/volcano/list/status"),
      fetchMagmaAuthJson<{ data?: MagmaVenRaw[] }>("/api/v2/volcano/ven?page=1"),
      fetchMagmaAuthJson<{ data?: MagmaEarthquakeRaw[] }>("/api/v2/earthquake-tsunami?page=1"),
      fetchMagmaAuthJson<{ data?: MagmaGroundMovementRaw[] }>("/api/v2/ground-movement?page=1"),
    ]);

    const [volcanoListRes, statusRes, venRes, eqRes, gmRes] = results;

    if (results.every((r) => r.status === "rejected")) {
      const firstError = results.find(
        (r): r is PromiseRejectedResult => r.status === "rejected"
      )?.reason;
      throw firstError instanceof Error
        ? firstError
        : new Error("Seluruh feed API MAGMA gagal dimuat.");
    }

    const failedFeeds: string[] = [];
    const staleFallback = cached.record?.value;

    const volcanoes =
      volcanoListRes.status === "fulfilled"
        ? normalizeVolcanoes(Array.isArray(volcanoListRes.value) ? volcanoListRes.value : [])
        : (failedFeeds.push("volcano/list"), staleFallback?.volcanoes ?? []);

    const statusSummary =
      statusRes.status === "fulfilled"
        ? Array.isArray(statusRes.value?.latest)
          ? statusRes.value.latest
          : []
        : (failedFeeds.push("volcano/list/status"), staleFallback?.statusSummary ?? []);

    const eruptions =
      venRes.status === "fulfilled"
        ? normalizeEruptions(Array.isArray(venRes.value?.data) ? venRes.value.data : [])
        : (failedFeeds.push("volcano/ven"), staleFallback?.eruptions ?? []);

    const earthquakes =
      eqRes.status === "fulfilled"
        ? normalizeEarthquakes(Array.isArray(eqRes.value?.data) ? eqRes.value.data : [])
        : (failedFeeds.push("earthquake-tsunami"), staleFallback?.earthquakes ?? []);

    const groundMovements =
      gmRes.status === "fulfilled"
        ? normalizeGroundMovements(Array.isArray(gmRes.value?.data) ? gmRes.value.data : [])
        : (failedFeeds.push("ground-movement"), staleFallback?.groundMovements ?? []);

    if (failedFeeds.length > 0) {
      console.warn(
        `[geochain-backend] Sebagian feed MAGMA gagal dimuat (${failedFeeds.join(", ")}); feed lain tetap disajikan.`
      );
    }

    const payload: HazardFeedPayload = {
      volcanoes,
      eruptions,
      earthquakes,
      groundMovements,
      statusSummary,
      ...(failedFeeds.length > 0 ? { failedFeeds } : {}),
    };

    const usedStaleFallback = failedFeeds.length > 0 && Boolean(staleFallback);
    const ttlSeconds =
      failedFeeds.length > 0
        ? Math.max(30, Math.min(env.magmaCacheTtlSeconds, 60))
        : env.magmaCacheTtlSeconds;
    const saved = await writeCacheAsync(FEED_CACHE_KEY, payload, ttlSeconds);
    globalForMagma.__magmaPartialStaleFetchedAt = usedStaleFallback ? saved.fetchedAt : undefined;
    const latestPub = payload.eruptions[0]?.publishedAt || saved.fetchedAt;

    return {
      data: payload,
      attribution: buildAttribution(
        saved.fetchedAt,
        saved.expiresAt,
        false,
        usedStaleFallback,
        latestPub
      ),
    };
  } catch (err) {
    // Jika upstream MAGMA sementara gagal tapi ada cache lama, tandai isStale=true (Bagian 8.4)
    if (cached.record) {
      const latestPub = cached.record.value.eruptions[0]?.publishedAt || cached.record.fetchedAt;
      return {
        data: cached.record.value,
        attribution: buildAttribution(
          cached.record.fetchedAt,
          cached.record.expiresAt,
          true,
          true,
          latestPub
        ),
      };
    }
      throw err;
    }
  })();

  globalForMagma.__magmaFeedPromise = feedTask;
  try {
    return await feedTask;
  } finally {
    globalForMagma.__magmaFeedPromise = undefined;
  }
}

/**
 * Proxy server-side untuk endpoint resmi Geospatial API:
 * GET /api/public/geohazard/my-location?lat=&lng= (point-in-polygon KRB resmi PVMBG)
 */
export async function lookupMagmaLocationAwareness(
  lat: number,
  lng: number
): Promise<{ data: MagmaLocationAwareness; attribution: DataAttribution }> {
  const env = getServerEnv();
  const key = `magma_loc_${lat.toFixed(3)}_${lng.toFixed(3)}`;
  const cached = await readCacheAsync<MagmaLocationAwareness>(key);

  if (cached.record && !cached.isExpired) {
    return {
      data: cached.record.value,
      attribution: buildAttribution(
        cached.record.fetchedAt,
        cached.record.expiresAt,
        true,
        false,
        cached.record.fetchedAt
      ),
    };
  }

  const url = `${env.magmaBaseUrl}/api/public/geohazard/my-location?lat=${encodeURIComponent(
    lat
  )}&lng=${encodeURIComponent(lng)}`;

  try {
    const res = await fetchWithTimeout(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Lookup lokasi KRB MAGMA gagal (HTTP ${res.status}).`);
    }

    const body = (await res.json()) as { success?: boolean; data?: MagmaLocationAwareness };
    if (!body.data) {
      throw new Error("Respons lookup lokasi KRB MAGMA tidak valid.");
    }

    const saved = await writeCacheAsync(key, body.data, 1800); // cache 30 menit (poligon KRB relatif statis)
    return {
      data: body.data,
      attribution: buildAttribution(saved.fetchedAt, saved.expiresAt, false, false, saved.fetchedAt),
    };
  } catch (err) {
    if (cached.record) {
      return {
        data: cached.record.value,
        attribution: buildAttribution(
          cached.record.fetchedAt,
          cached.record.expiresAt,
          true,
          true,
          cached.record.fetchedAt
        ),
      };
    }
    throw err;
  }
}
