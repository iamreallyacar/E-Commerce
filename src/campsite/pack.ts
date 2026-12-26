import type { CampsiteGearItem, CampsiteVariantOption } from "@/catalogue/campsite";
import { clampToZone, normalizeRotationDeg, type PlacedGearItem, type PlacementZone } from "./layout";

export type PackPresetId = "saiko-22" | "ridge-45" | "kei-trunk";

export interface PackCapacityPreset {
  id: PackPresetId;
  label: string;
  maxWeightGrams: number;
  maxVolumeMl: number;
  description: string;
}

export const PACK_CAPACITY_PRESETS: PackCapacityPreset[] = [
  {
    id: "saiko-22",
    label: "Saiko 22L Daypack",
    maxWeightGrams: 8_000,
    maxVolumeMl: 22_000,
    description: "Light day-hike & lakefront picnic load.",
  },
  {
    id: "ridge-45",
    label: "Ridge 45L Overnight Pack",
    maxWeightGrams: 16_000,
    maxVolumeMl: 45_000,
    description: "Weekend overnight kit for one camper.",
  },
  {
    id: "kei-trunk",
    label: "Kei Car Trunk",
    maxWeightGrams: 60_000,
    maxVolumeMl: 180_000,
    description: "Basecamp road-trip setup with room for extras.",
  },
];

export const DEFAULT_PACK_PRESET_ID: PackPresetId = "ridge-45";
export const CAMPSITE_STORAGE_KEY = "hoshizora:campsite-layout:v1";

export interface PersistedCampsiteState {
  presetId: PackPresetId;
  items: PlacedGearItem[];
}

export interface PackSummary {
  preset: PackCapacityPreset;
  itemCount: number;
  totalWeightGrams: number;
  totalVolumeMl: number;
  totalPrice: number;
  weightRatio: number;
  volumeRatio: number;
  weightOver: boolean;
  volumeOver: boolean;
  isOverCapacity: boolean;
  missingSpecCount: number;
}

export function packPresetById(id: string | null | undefined): PackCapacityPreset {
  return PACK_CAPACITY_PRESETS.find((preset) => preset.id === id) ?? {
    id: "ridge-45",
    label: "Ridge 45L Overnight Pack",
    maxWeightGrams: 16_000,
    maxVolumeMl: 45_000,
    description: "Weekend overnight kit for one camper.",
  };
}

export function isPackPresetId(value: unknown): value is PackPresetId {
  return value === "saiko-22" || value === "ridge-45" || value === "kei-trunk";
}

export function defaultVariantForProduct(
  variants: CampsiteVariantOption[],
): CampsiteVariantOption | null {
  if (variants.length === 0) return null;
  return variants.find((v) => v.available > 0) ?? variants[0] ?? null;
}

export function resolveSelectedVariant(
  product: CampsiteGearItem,
  preferredVariantId: string | null | undefined,
): CampsiteVariantOption | null {
  if (preferredVariantId) {
    const match = product.variants.find((v) => v.id === preferredVariantId);
    if (match) return match;
  }
  return defaultVariantForProduct(product.variants);
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`;
  }
  return `${String(Math.round(grams))} g`;
}

export function formatVolumeLiters(ml: number): string {
  return `${(ml / 1000).toFixed(1)} L`;
}

export function calculatePackSummary(
  items: PlacedGearItem[],
  gearById: ReadonlyMap<string, CampsiteGearItem>,
  preset: PackCapacityPreset,
): PackSummary {
  let itemCount = 0;
  let totalWeightGrams = 0;
  let totalVolumeMl = 0;
  let totalPrice = 0;
  let missingSpecCount = 0;

  for (const item of items) {
    const product = gearById.get(item.productId);
    if (!product) continue;
    itemCount += 1;
    if (product.weightGrams === null || product.packedVolumeMl === null) {
      missingSpecCount += 1;
    }
    totalWeightGrams += product.weightGrams ?? 0;
    totalVolumeMl += product.packedVolumeMl ?? 0;
    const variant = resolveSelectedVariant(product, item.variantId);
    totalPrice += variant?.price ?? product.minPrice;
  }

  const weightRatio = preset.maxWeightGrams > 0 ? totalWeightGrams / preset.maxWeightGrams : 0;
  const volumeRatio = preset.maxVolumeMl > 0 ? totalVolumeMl / preset.maxVolumeMl : 0;
  const weightOver = totalWeightGrams > preset.maxWeightGrams;
  const volumeOver = totalVolumeMl > preset.maxVolumeMl;

  return {
    preset,
    itemCount,
    totalWeightGrams,
    totalVolumeMl,
    totalPrice,
    weightRatio,
    volumeRatio,
    weightOver,
    volumeOver,
    isOverCapacity: weightOver || volumeOver,
    missingSpecCount,
  };
}

function isPlacementZone(value: unknown): value is PlacementZone {
  return value === "ground" || value === "table";
}

export function parsePersistedCampsite(raw: string | null): PersistedCampsiteState | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const record = parsed as Record<string, unknown>;
  const presetId: PackPresetId = isPackPresetId(record.presetId)
    ? record.presetId
    : DEFAULT_PACK_PRESET_ID;

  if (!Array.isArray(record.items)) return null;
  const items: PlacedGearItem[] = [];
  for (let i = 0; i < record.items.length; i += 1) {
    const entry: unknown = record.items[i];
    if (typeof entry !== "object" || entry === null) continue;
    const rec = entry as Record<string, unknown>;
    if (typeof rec.productId !== "string" || rec.productId.trim() === "") continue;
    const zone: PlacementZone = isPlacementZone(rec.zone) ? rec.zone : "ground";
    const clamped = clampToZone(
      zone,
      typeof rec.x === "number" ? rec.x : 0,
      typeof rec.z === "number" ? rec.z : 0,
    );
    const instanceId =
      typeof rec.instanceId === "string" && rec.instanceId.trim() !== ""
        ? rec.instanceId
        : `placed-restored-${String(i + 1)}`;
    const variantId =
      typeof rec.variantId === "string" && rec.variantId.trim() !== "" ? rec.variantId : null;
    items.push({
      instanceId,
      productId: rec.productId,
      variantId,
      zone,
      x: clamped.x,
      z: clamped.z,
      rotationYDeg: normalizeRotationDeg(typeof rec.rotationYDeg === "number" ? rec.rotationYDeg : 0),
    });
  }

  return { presetId, items };
}

export function reconcilePersistedItems(
  items: PlacedGearItem[],
  gearById: ReadonlyMap<string, CampsiteGearItem>,
): { validItems: PlacedGearItem[]; removedCount: number } {
  const validItems: PlacedGearItem[] = [];
  let removedCount = 0;

  for (const item of items) {
    const product = gearById.get(item.productId);
    if (!product) {
      removedCount += 1;
      continue;
    }
    const resolvedVariant = resolveSelectedVariant(product, item.variantId);
    validItems.push({
      ...item,
      variantId: resolvedVariant?.id ?? null,
    });
  }

  return { validItems, removedCount };
}
