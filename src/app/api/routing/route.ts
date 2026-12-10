import { z } from "zod";
import { listReports } from "@/lib/report-store";
import { fail, upstream } from "@/lib/http";

const point = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]); // [lon, lat]
const body = z.object({ start: point, end: point });

// Kotak kira-kira 100 m di sekitar titik penutupan
function box({ lon, lat }: { lon: number; lat: number }) {
  const d = 0.00045;
  return [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]];
}

export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "start dan end harus [lon, lat]");
  const key = process.env.ORS_API_KEY;
  if (!key) return fail(503, "ORS_API_KEY belum diatur");

  const ask = (extra: object) =>
    upstream("https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({ coordinates: [p.data.start, p.data.end], ...extra }),
    });

  const reports = listReports();
  const closures = reports.filter((r) => r.status === "Verified" && r.category === "Road Blocked");
  const warnings = reports.filter((r) => ["New", "Reviewed"].includes(r.status) && r.category !== "Normal");

  let route;
  try {
    route = await ask({ alternative_routes: { target_count: 2 } }).catch(() => ask({}));
  } catch (e) {
    return fail(502, "Layanan routing gagal", (e as Error).message);
  }

  let avoiding = null;
  let avoidingError: string | null = null;
  if (closures.length) {
    try {
      avoiding = await ask({ options: { avoid_polygons: { type: "MultiPolygon", coordinates: closures.map(box) } } });
    } catch (e) {
      avoidingError = (e as Error).message;
    }
  }

  return Response.json({ route, avoiding, avoidingError, closures, warnings, fetchedAt: new Date().toISOString() });
}
