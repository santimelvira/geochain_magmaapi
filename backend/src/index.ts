import express, { type NextFunction, type Request, type Response } from "express";
import { getServerEnv } from "./config/env";
import { apiRouter } from "./routes/apiRouter";

const env = getServerEnv();
const app = express();

app.disable("x-powered-by");

// Security headers & CORS controlled strictly to configured frontend origin
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  const origin = req.headers.origin;
  if (origin && origin === env.frontendOrigin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  next();
});

// Simple in-memory rate limiter (120 requests/min per IP)
const rateBucket = new Map<string, { count: number; resetAt: number }>();
app.use((req: Request, res: Response, next: NextFunction) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const entry = rateBucket.get(ip);

  if (!entry || now >= entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + 60_000 });
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > 120) {
    res.status(429).json({
      success: false,
      error: "Terlalu banyak permintaan. Silakan coba kembali dalam beberapa saat.",
    });
    return;
  }

  next();
});

app.use(express.json({ limit: "256kb" }));

app.use("/api", apiRouter);

// Global fallback error handler (tanpa membocorkan stack trace / secret)
app.use((_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: "Terjadi kesalahan internal pada server backend GEOCHAIN.",
  });
});

app.listen(env.port, () => {
  console.log(`[geochain-backend] Running at http://localhost:${env.port}`);
});
