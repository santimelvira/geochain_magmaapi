import { fail, upstream } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.MAGMA_API_URL;
  if (!url) return fail(503, "Akses MAGMA belum dikonfigurasi");
  const token = process.env.MAGMA_API_TOKEN;
  try {
    const raw = await upstream(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    return Response.json({ raw, source: "MAGMA Indonesia", fetchedAt: new Date().toISOString() });
  } catch (e) {
    return fail(502, "MAGMA gagal", (e as Error).message);
  }
}
