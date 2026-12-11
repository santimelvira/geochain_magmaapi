import express, { type NextFunction, type Request, type Response } from "express";
import { getServerEnv } from "./config/env";
import { apiRouter } from "./routes/apiRouter";

const env = getServerEnv();
const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.trustProxy);

// Security headers & CORS controlled strictly to configured frontend origin
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  const origin = req.headers.origin;
  if (origin && origin === env.frontendOrigin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});

// In-memory rate limiter dengan pembersihan otomatis
const WINDOW_MS = 60_000;
const MAX_GENERAL_REQUESTS = env.rateLimitMaxPerMinute;
const MAX_LOGIN_REQUESTS = 15;
const rateBucket = new Map<string, { count: number; resetAt: number }>();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateBucket.entries()) {
    if (now >= entry.resetAt) {
      rateBucket.delete(key);
    }
  }
}, WINDOW_MS);
cleanupTimer.unref();

function consumeRateBucket(bucketKey: string, limit: number): boolean {
  const now = Date.now();
  const entry = rateBucket.get(bucketKey);

  if (!entry || now >= entry.resetAt) {
    rateBucket.set(bucketKey, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }

  entry.count += 1;
  return entry.count <= limit;
}

// Batas umum per IP (dapat diatur lewat RATE_LIMIT_MAX_PER_MINUTE)
app.use((req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (!consumeRateBucket(`api:${ip}`, MAX_GENERAL_REQUESTS)) {
    res.status(429).json({
      success: false,
      error: "Terlalu banyak permintaan. Silakan coba kembali dalam beberapa saat.",
    });
    return;
  }
  next();
});

app.use(express.json({ limit: "256kb" }));

// Batas khusus login (15/menit per kombinasi IP + email ter-normalisasi)
app.use("/api/auth/login", (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== "POST") {
    next();
    return;
  }
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const normalizedEmail =
    typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const loginKey = `login:${ip}:${normalizedEmail || "anonymous"}`;

  if (!consumeRateBucket(loginKey, MAX_LOGIN_REQUESTS)) {
    res.status(429).json({
      success: false,
      error: "Terlalu banyak percobaan login. Silakan tunggu 1 menit sebelum mencoba lagi.",
    });
    return;
  }
  next();
});

app.use("/api", apiRouter);

// Global fallback error handler (tanpa membocorkan stack trace / secret)
app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const detail = err instanceof Error ? err.message : "Unknown error";
  console.error(`[geochain-backend] Unhandled error on ${req.method} ${req.path}: ${detail}`);
  res.status(500).json({
    success: false,
    error: "Terjadi kesalahan internal pada server backend GEOCHAIN.",
  });
});

const server = app.listen(env.port, () => {
  console.log(`[geochain-backend] Running at http://localhost:${env.port}`);
});

function gracefulShutdown(signal: string) {
  console.log(`[geochain-backend] Received ${signal}, shutting down...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
