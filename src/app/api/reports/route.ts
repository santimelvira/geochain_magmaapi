import { reportInputSchema } from "@/lib/report-schema";
import { addReport, listReports } from "@/lib/report-store";
import { fail } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ data: listReports() });
}

export async function POST(req: Request) {
  const p = reportInputSchema.safeParse(await req.json().catch(() => null));
  if (!p.success) return fail(400, "Data laporan tidak valid", p.error.issues);
  return Response.json({ data: addReport(p.data) }, { status: 201 });
}
