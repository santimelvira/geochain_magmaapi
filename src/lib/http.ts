export const fail = (status: number, error: string, detail?: unknown) =>
  Response.json({ error, detail }, { status });

export async function upstream(url: string, init: RequestInit = {}) {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`Penyedia membalas HTTP ${res.status}`);
  return res.json();
}