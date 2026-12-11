import type { ApiEnvelope } from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isApiEnvelope<T>(value: unknown): value is ApiEnvelope<T> {
  if (!isRecord(value) || typeof value.success !== "boolean") return false;
  return !value.success || "data" in value;
}

export async function fetchApiEnvelope<T>(
  path: string,
  signal?: AbortSignal
): Promise<ApiEnvelope<T>> {
  const response = await fetch(path, { cache: "no-store", signal });
  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new Error(`Respons dari ${path} bukan JSON yang valid.`);
  }

  if (!isApiEnvelope<T>(payload)) {
    throw new Error(`Format respons dari ${path} tidak sesuai kontrak API.`);
  }

  if (!response.ok || !payload.success) {
    const message =
      typeof payload.error === "string"
        ? payload.error
        : `Permintaan ke ${path} gagal (HTTP ${response.status}).`;
    throw new Error(message);
  }

  return payload;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}
