import type {
  HazardFeedPayload,
  MagmaLocationAwareness,
  NormalizedHazardEvent,
} from "@/types";

export interface AshObservationExtract {
  observedDirection: string | null;
  observedColumnHeight: string | null;
  observedPlumeNote: string | null;
  hasVonaFlag: boolean | null;
}

export interface HazardMetadataEntry {
  label: string;
  value: string;
}

export function formatWibDate(value: string | null | undefined): string {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return (
    new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(date) + " WIB"
  );
}

export function eventCategoryLabel(category: NormalizedHazardEvent["category"]): string {
  const labels: Record<NormalizedHazardEvent["category"], string> = {
    volcano: "Gunung Api",
    eruption: "Letusan Gunung Api (VEN)",
    earthquake: "Gempa Bumi",
    tsunami: "Potensi Tsunami",
    ground_movement: "Gerakan Tanah",
  };
  return labels[category];
}

export function decodeEventId(rawId: string): string {
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
}

export function findEventById(
  feed: HazardFeedPayload | null,
  id: string
): NormalizedHazardEvent | null {
  if (!feed || !id) return null;
  const allEvents = [
    ...feed.eruptions,
    ...feed.volcanoes,
    ...feed.earthquakes,
    ...feed.groundMovements,
  ];
  return allEvents.find((item) => item.id === id) ?? null;
}

export function findMatchedVolcano(
  feed: HazardFeedPayload | null,
  event: NormalizedHazardEvent | null
): NormalizedHazardEvent | null {
  if (!feed || !event || !event.metadata.volcanoCode) return null;
  if (event.category === "volcano") return event;
  return (
    feed.volcanoes.find(
      (volcano) => volcano.metadata.volcanoCode === event.metadata.volcanoCode
    ) ?? null
  );
}

/**
 * Mengekstrak hanya informasi observasi visual yang tertulis eksplisit
 * pada teks resmi MAGMA VEN tanpa mengarang arah, jarak, atau radius.
 */
export function extractAshObservation(
  event: NormalizedHazardEvent,
  matchedVolcano: NormalizedHazardEvent | null
): AshObservationExtract {
  const text = event.summary?.trim() ?? "";
  const isVolcanicContext =
    event.category === "eruption" || event.category === "volcano";
  const mentionsPlumeOrAsh = /\b(abu|kolom|letusan|erupsi|asap)\b/i.test(text);

  let observedDirection: string | null = null;
  let observedColumnHeight: string | null = null;

  if (isVolcanicContext && mentionsPlumeOrAsh && text.length > 0) {
    const dirMatch = text.match(
      /(?:ke arah|mengarah ke|teramati[^.]{0,60}?ke arah)\s+([^.;\n]+?)(?=(?:\s+dengan\b|\s+dan\s+tinggi\b|\s+berwarna\b|[.;\n]|$))/i
    );
    if (dirMatch && dirMatch[1]) {
      const cleaned = dirMatch[1].replace(/\s+/g, " ").trim();
      if (cleaned.length >= 3 && cleaned.length <= 80) {
        observedDirection = cleaned;
      }
    }

    const colMatch = text.match(
      /tinggi\s+kolom\s+(?:abu|letusan)[^.;\n]*?(?:±|sekitar|~)?\s*\d[\d.,]*\s*(?:m|meter|km)[^.;\n]*/i
    );
    if (colMatch && colMatch[0]) {
      observedColumnHeight = colMatch[0].replace(/\s+/g, " ").trim();
    }
  }

  const hasVonaFlag =
    typeof event.metadata.hasVona === "boolean"
      ? event.metadata.hasVona
      : typeof matchedVolcano?.metadata.hasVona === "boolean"
        ? matchedVolcano.metadata.hasVona
        : null;

  const observedPlumeNote =
    observedDirection || observedColumnHeight ? text : null;

  return {
    observedDirection,
    observedColumnHeight,
    observedPlumeNote,
    hasVonaFlag,
  };
}

export function resolveRecommendedRadius(
  event: NormalizedHazardEvent,
  matchedVolcano: NormalizedHazardEvent | null
): { radiusKm: number | null; sourceNote: string | null } {
  const eventRadius = event.metadata.recommendedRadiusKm;
  if (typeof eventRadius === "number" && Number.isFinite(eventRadius) && eventRadius > 0) {
    return {
      radiusKm: eventRadius,
      sourceNote:
        event.category === "eruption"
          ? "Diekstrak dari teks rekomendasi resmi PVMBG (VEN)"
          : "Berdasarkan tingkat aktivitas resmi gunung api (MAGMA)",
    };
  }

  const volcanoRadius = matchedVolcano?.metadata.recommendedRadiusKm;
  if (
    typeof volcanoRadius === "number" &&
    Number.isFinite(volcanoRadius) &&
    volcanoRadius > 0
  ) {
    return {
      radiusKm: volcanoRadius,
      sourceNote: `Berdasarkan status gunung api terkait (${matchedVolcano?.officialStatus ?? "MAGMA"})`,
    };
  }

  return { radiusKm: null, sourceNote: null };
}

export function resolveAdministrativeRegion(
  event: NormalizedHazardEvent,
  matchedVolcano: NormalizedHazardEvent | null,
  krbData: MagmaLocationAwareness | null
): string | null {
  const krbParts = [krbData?.kab_kota, krbData?.provinsi].filter(Boolean);
  if (krbParts.length > 0) {
    return krbParts.join(", ");
  }
  if (matchedVolcano && matchedVolcano.id !== event.id && matchedVolcano.region) {
    return matchedVolcano.region;
  }
  if (event.category === "volcano" && event.region) {
    return event.region;
  }
  return null;
}

export function buildMagmaMetadataEntries(
  event: NormalizedHazardEvent,
  matchedVolcano: NormalizedHazardEvent | null
): HazardMetadataEntry[] {
  const { metadata } = event;
  const entries: HazardMetadataEntry[] = [];

  const volcanoCode = metadata.volcanoCode || matchedVolcano?.metadata.volcanoCode;
  if (volcanoCode) {
    entries.push({ label: "Kode Gunung Api", value: volcanoCode });
  }

  const elevationM = metadata.elevationM ?? matchedVolcano?.metadata.elevationM;
  if (typeof elevationM === "number" && Number.isFinite(elevationM)) {
    entries.push({ label: "Elevasi Puncak", value: `${elevationM} mdpl` });
  }

  if (matchedVolcano && matchedVolcano.id !== event.id) {
    entries.push({
      label: "Status Gunung Api Terkini",
      value: matchedVolcano.officialStatus,
    });
    if (matchedVolcano.region) {
      entries.push({
        label: "Wilayah Gunung Api",
        value: matchedVolcano.region,
      });
    }
  }

  const hasVona =
    typeof metadata.hasVona === "boolean"
      ? metadata.hasVona
      : matchedVolcano?.metadata.hasVona;
  if (typeof hasVona === "boolean") {
    entries.push({
      label: "Indikator VONA (MAGMA)",
      value: hasVona
        ? "Tercatat aktif pada daftar gunung api (detail VONA belum diambil endpoint /api/magma)"
        : "Tidak tercatat aktif",
    });
  }

  const { radiusKm, sourceNote } = resolveRecommendedRadius(event, matchedVolcano);
  if (radiusKm !== null) {
    entries.push({
      label: "Radius Rekomendasi Aktivitas",
      value: sourceNote ? `${radiusKm} km (${sourceNote})` : `${radiusKm} km`,
    });
  }

  if (typeof metadata.magnitude === "number" && Number.isFinite(metadata.magnitude)) {
    entries.push({ label: "Magnitudo", value: `M ${metadata.magnitude}` });
  }
  if (typeof metadata.depthKm === "number" && Number.isFinite(metadata.depthKm)) {
    entries.push({ label: "Kedalaman", value: `${metadata.depthKm} km` });
  }
  if (metadata.tsunamiPotential) {
    entries.push({ label: "Potensi Tsunami", value: metadata.tsunamiPotential });
  }
  if (metadata.vulnerability) {
    entries.push({ label: "Kerentanan Gerakan Tanah", value: metadata.vulnerability });
  }

  return entries;
}
