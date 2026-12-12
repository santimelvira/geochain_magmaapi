import { app } from "./app";
import { getServerEnv } from "./config/env";

const env = getServerEnv();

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
