import { z } from "zod";
import { STATUSES } from "@/lib/report-schema";
import { setStatus } from "@/lib/report-store";
import { fail } from "@/lib/http";

const body = z.object({ status: z.enum(STATUSES) });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const token = process.env.REVIEWER_TOKEN;
  if (!token || req.headers.get("authorization") !== `Bearer ${token}`) return fail(401, "Tidak berwenang");
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "Status tidak valid");
  const r = setStatus((await ctx.params).id, p.data.status);
  if (r === "not_found") return fail(404, "Laporan tidak ditemukan");
  if (r === "invalid") return fail(409, "Perpindahan status tidak diizinkan");
  return Response.json({ data: r });
}
