import { fail, upstream } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const bbox = process.env.STUDY_BBOX; // selatan,barat,utara,timur
  if (!bbox) return fail(503, "STUDY_BBOX belum diatur");

  const query = new URL(req.url).searchParams.get("type") === "roads"
    ? `[out:json];way["highway"~"^(trunk|primary|secondary|tertiary)$"](${bbox});out geom;`
    : `[out:json];nwr["amenity"~"^(hospital|clinic|fire_station)$"](${bbox});out center;`;

  try {
    const json = await upstream("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "User-Agent": "GEOCHAIN-hackathon/0.1" },
      body: new URLSearchParams({ data: query }),
    });
    return Response.json({ data: json.elements, source: "OpenStreetMap contributors", fetchedAt: new Date().toISOString() });
  } catch (e) {
    return fail(502, "Overpass gagal", (e as Error).message);
  }
}
