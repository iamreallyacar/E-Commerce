import type { WeatherMood } from "@/weather/types";

export type PlacementZone = "ground" | "table";
export type LightingOverride = "weather" | "day" | "night";

export interface PlacedGearItem {
  instanceId: string;
  productId: string;
  variantId?: string | null;
  zone: PlacementZone;
  x: number;
  z: number;
  rotationYDeg: number;
}

export interface StarterLayoutItem {
  productId: string;
  zone: PlacementZone;
  x: number;
  z: number;
  rotationYDeg: number;
}

export interface StarterLayout {
  id: string;
  label: string;
  description: string;
  items: StarterLayoutItem[];
}

export interface LightingSpec {
  color: number;
  intensity: number;
  distance: number;
  heightOffset: number;
}

export interface CampsiteLightingPreset {
  effectiveMood: WeatherMood;
  isNightLike: boolean;
  skyTopColor: string;
  skyHorizonColor: string;
  fogColor: string;
  fogDensity: number;
  waterColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  emissiveIntensity: number;
  gearLightScale: number;
  showStars: boolean;
  showRain: boolean;
  exposure: number;
}

export const TABLE_CENTER_X = -1.65;
export const TABLE_CENTER_Z = 1.05;
export const TABLE_WIDTH = 1.4;
export const TABLE_DEPTH = 0.8;
export const TABLE_HEIGHT = 0.62;

export const GROUND_BOUNDS = {
  minX: -3.6,
  maxX: 3.6,
  minZ: -2.6,
  maxZ: 2.8,
} as const;

export const TABLE_BOUNDS = {
  minX: Number((TABLE_CENTER_X - TABLE_WIDTH / 2 + 0.12).toFixed(2)),
  maxX: Number((TABLE_CENTER_X + TABLE_WIDTH / 2 - 0.12).toFixed(2)),
  minZ: Number((TABLE_CENTER_Z - TABLE_DEPTH / 2 + 0.12).toFixed(2)),
  maxZ: Number((TABLE_CENTER_Z + TABLE_DEPTH / 2 - 0.12).toFixed(2)),
} as const;

const TABLE_DEFAULT_PRODUCTS = new Set([
  "prod-titanium-mug",
  "prod-kawaguchi-stove",
  "prod-titanium-kettle",
  "prod-folding-spork",
  "prod-coffee-dripper",
  "prod-insulated-bottle",
  "prod-windscreen",
  "prod-led-lantern",
  "prod-trail-headlamp",
  "prod-mini-beacon",
  "prod-candle-lantern",
  "prod-tent-pole-repair",
]);

const GEAR_LIGHT_SPECS: Record<string, LightingSpec> = {
  "prod-led-lantern": { color: 0xffb35c, intensity: 4.5, distance: 7.5, heightOffset: 0.18 },
  "prod-candle-lantern": { color: 0xff9436, intensity: 2.8, distance: 5.2, heightOffset: 0.14 },
  "prod-mini-beacon": { color: 0xffe0a3, intensity: 2.2, distance: 4.2, heightOffset: 0.08 },
  "prod-trail-headlamp": { color: 0xff6b52, intensity: 2.0, distance: 4.5, heightOffset: 0.06 },
  "prod-string-lights": { color: 0xffc66e, intensity: 3.6, distance: 6.5, heightOffset: 0.25 },
};

export function defaultZoneForProduct(productId: string): PlacementZone {
  return TABLE_DEFAULT_PRODUCTS.has(productId) ? "table" : "ground";
}

export function gearLightSpecFor(productId: string): LightingSpec | null {
  return GEAR_LIGHT_SPECS[productId] ?? null;
}

export function surfaceYForZone(zone: PlacementZone): number {
  return zone === "table" ? TABLE_HEIGHT : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeRotationDeg(deg: number): number {
  if (!Number.isFinite(deg)) return 0;
  const wrapped = ((Math.round(deg) % 360) + 360) % 360;
  return wrapped;
}

export function clampToZone(zone: PlacementZone, x: number, z: number): { x: number; z: number } {
  const bounds = zone === "table" ? TABLE_BOUNDS : GROUND_BOUNDS;
  const safeX = Number.isFinite(x) ? x : (bounds.minX + bounds.maxX) / 2;
  const safeZ = Number.isFinite(z) ? z : (bounds.minZ + bounds.maxZ) / 2;
  return {
    x: Number(clamp(safeX, bounds.minX, bounds.maxX).toFixed(2)),
    z: Number(clamp(safeZ, bounds.minZ, bounds.maxZ).toFixed(2)),
  };
}

export function moveItemBy(
  item: PlacedGearItem,
  dx: number,
  dz: number,
): PlacedGearItem {
  const next = clampToZone(item.zone, item.x + dx, item.z + dz);
  return { ...item, x: next.x, z: next.z };
}

export function switchItemZone(item: PlacedGearItem, nextZone: PlacementZone): PlacedGearItem {
  if (item.zone === nextZone) return item;
  const center =
    nextZone === "table"
      ? { x: TABLE_CENTER_X, z: TABLE_CENTER_Z }
      : { x: 0.4, z: 0.5 };
  const clamped = clampToZone(nextZone, center.x, center.z);
  return { ...item, zone: nextZone, x: clamped.x, z: clamped.z };
}

export function suggestPlacementPosition(
  zone: PlacementZone,
  existing: PlacedGearItem[],
): { x: number; z: number } {
  const inZone = existing.filter((item) => item.zone === zone);
  const candidates: [number, number][] =
    zone === "table"
      ? [
          [TABLE_CENTER_X, TABLE_CENTER_Z],
          [TABLE_CENTER_X - 0.36, TABLE_CENTER_Z - 0.14],
          [TABLE_CENTER_X + 0.36, TABLE_CENTER_Z - 0.14],
          [TABLE_CENTER_X - 0.36, TABLE_CENTER_Z + 0.16],
          [TABLE_CENTER_X + 0.36, TABLE_CENTER_Z + 0.16],
          [TABLE_CENTER_X, TABLE_CENTER_Z - 0.2],
          [TABLE_CENTER_X, TABLE_CENTER_Z + 0.2],
        ]
      : [
          [0.45, -0.45],
          [1.85, 0.35],
          [-0.25, 1.35],
          [1.25, 1.7],
          [-2.35, -0.75],
          [2.35, -1.25],
          [0.95, -1.75],
          [-1.25, -1.65],
        ];

  const minSpacing = zone === "table" ? 0.22 : 0.7;
  for (const [cx, cz] of candidates) {
    const occupied = inZone.some((item) => Math.hypot(item.x - cx, item.z - cz) < minSpacing);
    if (!occupied) {
      return clampToZone(zone, cx, cz);
    }
  }

  const angle = inZone.length * 1.15;
  const radius = zone === "table" ? 0.26 : 1.4;
  const centerX = zone === "table" ? TABLE_CENTER_X : 0.2;
  const centerZ = zone === "table" ? TABLE_CENTER_Z : 0.2;
  return clampToZone(zone, centerX + Math.cos(angle) * radius, centerZ + Math.sin(angle) * radius);
}

export function resolveLightingPreset(
  mood: WeatherMood,
  override: LightingOverride,
): CampsiteLightingPreset {
  const effectiveMood: WeatherMood =
    override === "day" ? "clear-day" : override === "night" ? "starlit-night" : mood;

  switch (effectiveMood) {
    case "rain":
      return {
        effectiveMood,
        isNightLike: false,
        skyTopColor: "#546373",
        skyHorizonColor: "#8c98a3",
        fogColor: "#8895a1",
        fogDensity: 0.045,
        waterColor: "#4f6270",
        hemiSkyColor: "#b4c3d1",
        hemiGroundColor: "#4b4a42",
        hemiIntensity: 1.15,
        keyColor: "#dce6f0",
        keyIntensity: 0.9,
        keyPosition: [5, 10, 4],
        emissiveIntensity: 1.2,
        gearLightScale: 0.45,
        showStars: false,
        showRain: true,
        exposure: 1.0,
      };
    case "dusk":
      return {
        effectiveMood,
        isNightLike: true,
        skyTopColor: "#334263",
        skyHorizonColor: "#d98d62",
        fogColor: "#9c6e69",
        fogDensity: 0.032,
        waterColor: "#3d4a66",
        hemiSkyColor: "#d99b7a",
        hemiGroundColor: "#3b2f2d",
        hemiIntensity: 0.85,
        keyColor: "#ffaa6e",
        keyIntensity: 1.45,
        keyPosition: [-8, 3.5, -6],
        emissiveIntensity: 2.1,
        gearLightScale: 0.85,
        showStars: true,
        showRain: false,
        exposure: 1.08,
      };
    case "starlit-night":
      return {
        effectiveMood,
        isNightLike: true,
        skyTopColor: "#0e1526",
        skyHorizonColor: "#1f2e4d",
        fogColor: "#152038",
        fogDensity: 0.036,
        waterColor: "#142038",
        hemiSkyColor: "#637ea8",
        hemiGroundColor: "#1b2029",
        hemiIntensity: 0.42,
        keyColor: "#9db8e6",
        keyIntensity: 0.65,
        keyPosition: [6, 9, -7],
        emissiveIntensity: 2.8,
        gearLightScale: 1.35,
        showStars: true,
        showRain: false,
        exposure: 1.15,
      };
    case "clear-day":
    default:
      return {
        effectiveMood: "clear-day",
        isNightLike: false,
        skyTopColor: "#6a93bf",
        skyHorizonColor: "#e6dcc8",
        fogColor: "#d7d5cc",
        fogDensity: 0.022,
        waterColor: "#53809e",
        hemiSkyColor: "#d9e8f5",
        hemiGroundColor: "#6e614e",
        hemiIntensity: 1.25,
        keyColor: "#fff2d6",
        keyIntensity: 2.1,
        keyPosition: [8, 11, 6],
        emissiveIntensity: 0.55,
        gearLightScale: 0,
        showStars: false,
        showRain: false,
        exposure: 1.02,
      };
  }
}

export const STARTER_LAYOUTS: StarterLayout[] = [
  {
    id: "solo-overnight",
    label: "Solo Overnight",
    description: "Tent, sleeping pad, stove, lantern, and mug ready by the shore.",
    items: [
      { productId: "prod-fuji-dome-tent", zone: "ground", x: 0.75, z: -0.55, rotationYDeg: 25 },
      { productId: "prod-ridge-pack-45", zone: "ground", x: 2.25, z: 0.35, rotationYDeg: -35 },
      { productId: "prod-foam-pad", zone: "ground", x: -0.25, z: 1.25, rotationYDeg: 15 },
      { productId: "prod-led-lantern", zone: "table", x: TABLE_CENTER_X - 0.32, z: TABLE_CENTER_Z - 0.1, rotationYDeg: 20 },
      { productId: "prod-titanium-mug", zone: "table", x: TABLE_CENTER_X + 0.12, z: TABLE_CENTER_Z + 0.1, rotationYDeg: 0 },
      { productId: "prod-kawaguchi-stove", zone: "table", x: TABLE_CENTER_X + 0.42, z: TABLE_CENTER_Z - 0.08, rotationYDeg: -20 },
    ],
  },
  {
    id: "rainy-shelter",
    label: "Rainy Lake Day",
    description: "Tarp, ground sheet, dry sack, and hot coffee setup under cover.",
    items: [
      { productId: "prod-motoko-tarp", zone: "ground", x: 0.5, z: -0.2, rotationYDeg: 0 },
      { productId: "prod-ground-sheet", zone: "ground", x: 0.5, z: -0.2, rotationYDeg: 0 },
      { productId: "prod-dry-sack-15", zone: "ground", x: 1.9, z: 0.9, rotationYDeg: 30 },
      { productId: "prod-gear-tote", zone: "ground", x: -0.45, z: 1.15, rotationYDeg: -15 },
      { productId: "prod-coffee-dripper", zone: "table", x: TABLE_CENTER_X - 0.1, z: TABLE_CENTER_Z + 0.05, rotationYDeg: 10 },
      { productId: "prod-insulated-bottle", zone: "table", x: TABLE_CENTER_X + 0.34, z: TABLE_CENTER_Z - 0.08, rotationYDeg: 0 },
      { productId: "prod-trail-headlamp", zone: "table", x: TABLE_CENTER_X - 0.42, z: TABLE_CENTER_Z + 0.1, rotationYDeg: 40 },
    ],
  },
  {
    id: "stargazing",
    label: "Stargazing Camp",
    description: "Bivy, warm lantern, brass candle lantern, string lights, and beacon.",
    items: [
      { productId: "prod-solo-bivy", zone: "ground", x: 0.95, z: -0.65, rotationYDeg: -20 },
      { productId: "prod-down-sleeping-bag", zone: "ground", x: 0.95, z: 0.65, rotationYDeg: 15 },
      { productId: "prod-lantern-stand", zone: "ground", x: -0.55, z: -0.1, rotationYDeg: 0 },
      { productId: "prod-string-lights", zone: "ground", x: 1.95, z: 1.15, rotationYDeg: 25 },
      { productId: "prod-led-lantern", zone: "table", x: TABLE_CENTER_X - 0.3, z: TABLE_CENTER_Z - 0.08, rotationYDeg: 0 },
      { productId: "prod-candle-lantern", zone: "table", x: TABLE_CENTER_X + 0.12, z: TABLE_CENTER_Z - 0.1, rotationYDeg: 0 },
      { productId: "prod-mini-beacon", zone: "table", x: TABLE_CENTER_X + 0.44, z: TABLE_CENTER_Z + 0.12, rotationYDeg: 0 },
    ],
  },
];
