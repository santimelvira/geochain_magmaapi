import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  dbInsertAidDispatch,
  dbListAidDispatches,
  dbUpdateAidDispatch,
  isDatabaseAvailable,
  markDatabaseUnavailable,
} from "../lib/db/postgres";
import type {
  AgencyCode,
  AidDispatchOrder,
  Coordinate,
  DispatchPriority,
  DispatchStatus,
  HazardCategory,
  HazardFeedPayload,
  NormalizedHazardEvent,
  SessionUser,
} from "../types";

export const AGENCY_DIRECTORY: Record<AgencyCode, { name: string; shortName: string }> = {
  bpbd: { name: "BPBD & Pusdalops Daerah", shortName: "BPBD" },
  dinkes: { name: "Dinas Kesehatan & Ambulans", shortName: "Dinkes" },
  dinsos: { name: "Dinas Sosial & Logistik", shortName: "Dinsos" },
  pupr: { name: "Dinas PUPR & Alat Berat", shortName: "PUPR" },
  basarnas: { name: "Basarnas & Tim SAR", shortName: "Basarnas" },
  dishub: { name: "Dinas Perhubungan", shortName: "Dishub" },
};

interface AgencyRule {
  agencyCode: AgencyCode;
  aidPackage: string;
  recommendedAction: string;
}

function getDispatchStorePath(): string {
  return path.join(process.cwd(), ".cache", "aid_dispatches_v1.json");
}

const globalForDispatch = globalThis as unknown as {
  __geochainDispatches?: AidDispatchOrder[];
};

function loadLocalDispatches(): AidDispatchOrder[] {
  if (globalForDispatch.__geochainDispatches) {
    return globalForDispatch.__geochainDispatches;
  }
  const filePath = getDispatchStorePath();
  try {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as AidDispatchOrder[];
      if (Array.isArray(parsed)) {
        globalForDispatch.__geochainDispatches = parsed;
        return parsed;
      }
    }
  } catch {
    // fallback empty
  }
  globalForDispatch.__geochainDispatches = [];
  return globalForDispatch.__geochainDispatches;
}

function saveLocalDispatches(orders: AidDispatchOrder[]): void {
  globalForDispatch.__geochainDispatches = orders;
  try {
    const filePath = getDispatchStorePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(orders, null, 2), "utf8");
    fs.renameSync(tmp, filePath);
  } catch {
    // ignore on read-only FS
  }
}

export function deriveDispatchPriority(event: NormalizedHazardEvent): DispatchPriority {
  if (event.category === "tsunami" || event.metadata.hasTsunamiPotential) return "Extreme";
  if (event.category === "volcano") {
    const level = event.officialLevel ?? 1;
    if (level >= 4) return "Extreme";
    if (level === 3) return "Severe";
    return "Moderate";
  }
  if (event.category === "eruption") return "Severe";
  if (event.category === "earthquake") {
    const mag = event.metadata.magnitude ?? 0;
    if (mag >= 6.5) return "Extreme";
    if (mag >= 5.5) return "Severe";
    return "Moderate";
  }
  if (event.category === "ground_movement" && event.metadata.landslideLevel === "tinggi") {
    return "Severe";
  }
  return "Moderate";
}

/**
 * Matriks deterministik pemetaan jenis bencana geologi -> dinas terkait & paket bantuan.
 */
export function getAgencyRulesForHazard(category: HazardCategory): AgencyRule[] {
  switch (category) {
    case "volcano":
    case "eruption":
      return [
        {
          agencyCode: "bpbd",
          aidPackage: "Tenda pengungsian, evakuasi warga, & koordinasi barak",
          recommendedAction:
            "Siagakan regu evakuasi di sekitar radius rekomendasi PVMBG dan buka posko lapangan.",
        },
        {
          agencyCode: "dinkes",
          aidPackage: "Masker N95, obat ISPA, oksigen portabel, & tim medis",
          recommendedAction:
            "Distribusikan masker ke desa sekitar sektor angin dan siagakan rujukan puskesmas.",
        },
        {
          agencyCode: "dinsos",
          aidPackage: "Paket sembako, air bersih, & perlengkapan dapur umum",
          recommendedAction:
            "Salurkan logistik pangan ke barak pengungsian melalui koridor aman GeoRoute.",
        },
      ];
    case "tsunami":
      return [
        {
          agencyCode: "bpbd",
          aidPackage: "Evakuasi pesisir, logistik shelter dataran tinggi",
          recommendedAction:
            "Aktifkan jalur evakuasi menjauhi pantai menuju titik aman di luar KRB Tsunami.",
        },
        {
          agencyCode: "basarnas",
          aidPackage: "Tim SAR air, perahu karet, & peralatan penyelamatan",
          recommendedAction:
            "Siagakan unit pencarian dan penyelamatan pada sektor pesisir terdampak.",
        },
        {
          agencyCode: "dishub",
          aidPackage: "Rekayasa lalu lintas & pembukaan koridor evakuasi",
          recommendedAction:
            "Alihkan arus kendaraan dari jalur pantai menuju jalur lintas aman.",
        },
      ];
    case "earthquake":
      return [
        {
          agencyCode: "basarnas",
          aidPackage: "Tim SAR urban, peralatan ekstrikasi, & pencarian korban",
          recommendedAction:
            "Lakukan kaji cepat dan pencarian pada permukiman dekat episenter.",
        },
        {
          agencyCode: "dinkes",
          aidPackage: "Ambulans gawat darurat, kit trauma, & tenda triase",
          recommendedAction:
            "Kirim armada medis ke fasilitas kesehatan terdekat dengan rute bebas hambatan.",
        },
        {
          agencyCode: "dinsos",
          aidPackage: "Tenda keluarga, selimut, air bersih, & makanan siap saji",
          recommendedAction:
            "Distribusikan kebutuhan dasar bagi warga terdampak kerusakan rumah.",
        },
      ];
    case "ground_movement":
      return [
        {
          agencyCode: "pupr",
          aidPackage: "Alat berat ekskavator/loader & pembersihan material longsor",
          recommendedAction:
            "Buka badan jalan penghubung desa yang tertimbun material gerakan tanah.",
        },
        {
          agencyCode: "bpbd",
          aidPackage: "Evakuasi warga lereng rawan & pemasangan rambu bahaya",
          recommendedAction:
            "Koordinasikan evakuasi permukiman di sekitar mahkota/lereng longsor.",
        },
        {
          agencyCode: "dinsos",
          aidPackage: "Paket pangan darurat & bantuan logistik desa terisolasi",
          recommendedAction:
            "Kirim bantuan pangan melalui rute alternatif GeoRoute menuju wilayah terdampak.",
        },
      ];
  }
}

async function sendOptionalAgencyWebhook(order: AidDispatchOrder): Promise<boolean> {
  const webhookUrl = process.env.AGENCY_DISPATCH_WEBHOOK_URL?.trim();
  if (!webhookUrl) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4_000);
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "geochain.aid_dispatch",
        disclaimer:
          "Notifikasi koordinasi pengerahan bantuan berbasis data resmi MAGMA Indonesia (PVMBG), bukan peringatan dini resmi PVMBG.",
        order,
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Memilih kejadian aktif prioritas dari feed resmi MAGMA (4 bahaya geologi)
 * untuk menghasilkan notifikasi koordinasi bantuan ke dinas terkait secara idempoten.
 */
function selectDispatchableHazards(feed: HazardFeedPayload): NormalizedHazardEvent[] {
  const selected: NormalizedHazardEvent[] = [];

  // 1. Gunung Api Level III (Siaga) / Level IV (Awas) teratas (maks 2)
  const highVolcanoes = feed.volcanoes
    .filter((v) => (v.officialLevel ?? 1) >= 3)
    .sort((a, b) => (b.officialLevel ?? 0) - (a.officialLevel ?? 0))
    .slice(0, 2);
  selected.push(...highVolcanoes);

  // 2. Laporan Letusan terbaru (maks 2)
  selected.push(...feed.eruptions.slice(0, 2));

  // 3. Gempa M >= 5.0 atau berpotensi tsunami (maks 2)
  const significantQuakes = feed.earthquakes
    .filter((e) => e.category === "tsunami" || (e.metadata.magnitude ?? 0) >= 5.0)
    .slice(0, 2);
  selected.push(...significantQuakes);

  // 4. Tanggapan Gerakan Tanah / Longsor terbaru (maks 2)
  selected.push(...feed.groundMovements.slice(0, 2));

  return selected;
}

export async function syncAutoDispatchesFromMagma(
  feed: HazardFeedPayload
): Promise<{ createdCount: number; orders: AidDispatchOrder[] }> {
  const hazards = selectDispatchableHazards(feed);
  const existing = await listAidDispatchesAsync();
  const existingKeys = new Set(existing.map((o) => o.dedupeKey));
  let createdCount = 0;

  for (const ev of hazards) {
    const rules = getAgencyRulesForHazard(ev.category);
    const priority = deriveDispatchPriority(ev);

    for (const rule of rules) {
      const dedupeKey = `${ev.id}::${rule.agencyCode}`;
      if (existingKeys.has(dedupeKey)) continue;

      const nowIso = new Date().toISOString();
      const agency = AGENCY_DIRECTORY[rule.agencyCode];
      const order: AidDispatchOrder = {
        id: `dsp-${crypto.randomUUID().slice(0, 8)}`,
        dedupeKey,
        hazardId: ev.id,
        hazardCategory: ev.category,
        hazardTitle: ev.title,
        hazardOfficialStatus: ev.officialStatus,
        affectedArea: ev.region,
        coordinate: ev.coordinate,
        priority,
        agencyCode: rule.agencyCode,
        agencyName: agency.name,
        aidPackage: rule.aidPackage,
        recommendedAction: rule.recommendedAction,
        status: "Notified",
        autoGenerated: true,
        notifiedAt: nowIso,
        updatedAt: nowIso,
        webhookDelivered: false,
        auditTrail: [
          {
            at: nowIso,
            actorName: "Sistem Auto-Dispatch GEOCHAIN",
            actorAgency: "Pusdalops Terintegrasi MAGMA",
            fromStatus: "Notified",
            toStatus: "Notified",
            note: `Notifikasi otomatis dikirim ke ${agency.name} berdasarkan data resmi MAGMA (${ev.title}).`,
          },
        ],
      };

      order.webhookDelivered = await sendOptionalAgencyWebhook(order);

      if (isDatabaseAvailable()) {
        try {
          const inserted = await dbInsertAidDispatch(order);
          if (inserted) createdCount += 1;
        } catch (err) {
          markDatabaseUnavailable(err);
          existing.unshift(order);
          createdCount += 1;
        }
      } else {
        existing.unshift(order);
        createdCount += 1;
      }
      existingKeys.add(dedupeKey);
    }
  }

  if (!isDatabaseAvailable() && createdCount > 0) {
    saveLocalDispatches(existing);
  }

  const orders = await listAidDispatchesAsync();
  return { createdCount, orders };
}

export async function listAidDispatchesAsync(): Promise<AidDispatchOrder[]> {
  if (isDatabaseAvailable()) {
    try {
      return await dbListAidDispatches();
    } catch (err) {
      markDatabaseUnavailable(err);
    }
  }
  return [...loadLocalDispatches()].sort(
    (a, b) => new Date(b.notifiedAt).getTime() - new Date(a.notifiedAt).getTime()
  );
}

export async function createManualAidDispatchAsync(input: {
  affectedArea: string;
  hazardTitle: string;
  hazardCategory: HazardCategory;
  coordinate: Coordinate;
  priority: DispatchPriority;
  agencyCode: AgencyCode;
  aidPackage: string;
  recommendedAction: string;
  actor: SessionUser;
}): Promise<AidDispatchOrder> {
  const nowIso = new Date().toISOString();
  const agency = AGENCY_DIRECTORY[input.agencyCode];
  const order: AidDispatchOrder = {
    id: `dsp-${crypto.randomUUID().slice(0, 8)}`,
    dedupeKey: `manual::${crypto.randomUUID()}`,
    hazardId: `manual-${Date.now()}`,
    hazardCategory: input.hazardCategory,
    hazardTitle: input.hazardTitle,
    hazardOfficialStatus: "Koordinasi Lapangan Pusdalops",
    affectedArea: input.affectedArea,
    coordinate: input.coordinate,
    priority: input.priority,
    agencyCode: input.agencyCode,
    agencyName: agency.name,
    aidPackage: input.aidPackage,
    recommendedAction: input.recommendedAction,
    status: "Notified",
    autoGenerated: false,
    notifiedAt: nowIso,
    updatedAt: nowIso,
    webhookDelivered: false,
    auditTrail: [
      {
        at: nowIso,
        actorName: input.actor.name,
        actorAgency: input.actor.agency,
        fromStatus: "Notified",
        toStatus: "Notified",
        note: `Instruksi pengiriman bantuan manual ke ${agency.name} untuk wilayah ${input.affectedArea}.`,
      },
    ],
  };

  order.webhookDelivered = await sendOptionalAgencyWebhook(order);

  if (isDatabaseAvailable()) {
    try {
      await dbInsertAidDispatch(order);
      return order;
    } catch (err) {
      markDatabaseUnavailable(err);
    }
  }

  const orders = loadLocalDispatches();
  orders.unshift(order);
  saveLocalDispatches(orders);
  return order;
}

export async function updateAidDispatchStatusAsync(input: {
  dispatchId: string;
  toStatus: DispatchStatus;
  note: string;
  actor: SessionUser;
}): Promise<AidDispatchOrder | null> {
  const orders = await listAidDispatchesAsync();
  const target = orders.find((o) => o.id === input.dispatchId);
  if (!target) return null;

  const nowIso = new Date().toISOString();
  const fromStatus = target.status;
  target.status = input.toStatus;
  target.updatedAt = nowIso;
  target.auditTrail.unshift({
    at: nowIso,
    actorName: input.actor.name,
    actorAgency: input.actor.agency,
    fromStatus,
    toStatus: input.toStatus,
    note: input.note,
  });

  if (isDatabaseAvailable()) {
    try {
      await dbUpdateAidDispatch(target);
      return target;
    } catch (err) {
      markDatabaseUnavailable(err);
    }
  }

  saveLocalDispatches(orders);
  return target;
}
