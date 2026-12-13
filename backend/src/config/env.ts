import "dotenv/config";

const DEV_FALLBACK_SESSION_SECRET = "dev-only-insecure-fallback-change-in-env";

export function getServerEnv() {
  const portRaw = Number(process.env.PORT ?? "4000");
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 4000;

  const cacheTtlRaw = Number(process.env.MAGMA_CACHE_TTL_SECONDS ?? "120");
  // Paksa batas aman minimal 30 detik (aturan melarang polling < 3 detik)
  const cacheTtlSeconds = Number.isFinite(cacheTtlRaw) && cacheTtlRaw >= 30 ? cacheTtlRaw : 120;

  const rateLimitRaw = Number(process.env.RATE_LIMIT_MAX_PER_MINUTE ?? "120");
  const rateLimitMaxPerMinute =
    Number.isFinite(rateLimitRaw) && rateLimitRaw >= 10 ? Math.floor(rateLimitRaw) : 120;

  const trustProxyRaw = process.env.TRUST_PROXY?.trim().toLowerCase() || "";
  let trustProxy: boolean | number = false;
  if (trustProxyRaw === "true") {
    trustProxy = true;
  } else if (/^\d+$/.test(trustProxyRaw) && Number(trustProxyRaw) > 0) {
    trustProxy = Number(trustProxyRaw);
  }

  const rawSessionSecret = process.env.AUTH_SESSION_SECRET?.trim() || "";
  if (process.env.NODE_ENV === "production" && rawSessionSecret.length < 32) {
    throw new Error(
      "AUTH_SESSION_SECRET wajib diset minimal 32 karakter pada lingkungan produksi."
    );
  }

  return {
    port,
    databaseUrl: process.env.DATABASE_URL?.trim() || "",
    trustProxy,
    rateLimitMaxPerMinute,
    frontendOrigin: (process.env.FRONTEND_ORIGIN || "http://localhost:3000").replace(/\/+$/, ""),
    magmaBaseUrl: (process.env.MAGMA_API_BASE_URL || "https://vsi.esdm.go.id/data").replace(
      /\/+$/,
      ""
    ),
    magmaAppId: process.env.MAGMA_APP_ID?.trim() || "",
    magmaSecretKey: process.env.MAGMA_SECRET_KEY?.trim() || "",
    magmaCacheTtlSeconds: cacheTtlSeconds,
    orsApiKey: process.env.ORS_API_KEY?.trim() || "",
    orsBaseUrl: (process.env.ORS_BASE_URL || "https://api.heigit.org/openrouteservice").replace(
      /\/+$/,
      ""
    ),
    overpassApiUrl:
      process.env.OVERPASS_API_URL || "https://overpass-api.de/api/interpreter",
    openMeteoApiUrl:
      process.env.OPEN_METEO_API_URL || "https://api.open-meteo.com/v1/forecast",
    authSessionSecret: rawSessionSecret || DEV_FALLBACK_SESSION_SECRET,
    reviewerToken: process.env.REVIEWER_TOKEN?.trim() || "",
    officerEmail: process.env.OFFICER_DEMO_EMAIL?.trim() || "petugas@geochain.local",
    officerPassword: process.env.OFFICER_DEMO_PASSWORD?.trim() || "",
    verifierEmail: process.env.VERIFIER_DEMO_EMAIL?.trim() || "verifikator@geochain.local",
    verifierPassword: process.env.VERIFIER_DEMO_PASSWORD?.trim() || "",
  };
}
