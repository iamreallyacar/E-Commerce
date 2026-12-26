import type { StartingAccount } from "@/accounts";
import type { StartingCart } from "@/cart";
import type { StartingCategory, StartingProduct, StartingVariant } from "@/catalogue";
import type { StartingOrder } from "@/orders";
import type { StartingStock } from "@/stock";

export interface StartingData {
  accounts: StartingAccount[];
  categories: StartingCategory[];
  products: StartingProduct[];
  variants: StartingVariant[];
  stock: StartingStock[];
  carts: StartingCart[];
  orders: StartingOrder[];
}

interface SeedVariantSpec {
  id: string;
  sku: string;
  label: string;
  price: number;
  stock: number;
}

interface SeedProductSpec {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  pictures: string[];
  stock: number;
  day: number;
  weatherTags?: string[];
  tempRatingC?: number | null;
  modelUrl?: string | null;
  weightGrams?: number | null;
  packedVolumeMl?: number | null;
  variants?: SeedVariantSpec[];
}

const SEED_PRODUCTS: SeedProductSpec[] = [
  {
    id: "prod-titanium-mug",
    categoryId: "cat-cooking",
    name: "Titanium Mug",
    description: "A lightweight titanium mug that can go straight on a stove.",
    price: 2400,
    pictures: ["/pictures/titanium-mug.jpg"],
    stock: 10,
    day: 32,
    variants: [
      { id: "prod-titanium-mug", sku: "HCS-MUG-450", label: "450ml / Raw Titanium", price: 2400, stock: 10 },
      { id: "var-titanium-mug-600", sku: "HCS-MUG-600", label: "600ml / Raw Titanium", price: 2900, stock: 7 },
    ],
  },
  {
    id: "prod-fuji-dome-tent",
    categoryId: "cat-shelter",
    name: "Fuji 2-Person Dome Tent",
    description: "Freestanding double-wall dome tent built for lakeside wind and sudden rain.",
    price: 38500,
    pictures: ["/pictures/shelter.svg", "/pictures/campfire-detail.svg"],
    stock: 6,
    day: 31,
    variants: [
      { id: "var-fuji-dome-2p-olive", sku: "HCS-TENT-2P-OLV", label: "2P / Olive", price: 38500, stock: 6 },
      { id: "var-fuji-dome-2p-sand", sku: "HCS-TENT-2P-SND", label: "2P / Sand", price: 38500, stock: 2 },
      { id: "var-fuji-dome-3p-olive", sku: "HCS-TENT-3P-OLV", label: "3P / Olive", price: 44500, stock: 4 },
    ],
  },
  {
    id: "prod-motoko-tarp",
    categoryId: "cat-shelter",
    name: "Motosu Hex Tarp",
    description: "Ripstop nylon hex tarp with reinforced guyline corners for wide shade over camp.",
    price: 16800,
    pictures: ["/pictures/shelter.svg"],
    stock: 8,
    day: 30,
    variants: [
      { id: "var-motoko-tarp-m", sku: "HCS-TARP-M", label: "Medium (3.5m)", price: 16800, stock: 8 },
      { id: "var-motoko-tarp-l", sku: "HCS-TARP-L", label: "Large (4.5m)", price: 21800, stock: 0 },
    ],
  },
  {
    id: "prod-solo-bivy",
    categoryId: "cat-shelter",
    name: "Aokigahara Solo Bivy",
    description: "Compact waterproof bivy shelter for fast overnight ridge trips.",
    price: 21500,
    pictures: ["/pictures/shelter.svg"],
    stock: 3,
    day: 29,
  },
  {
    id: "prod-forged-stakes",
    categoryId: "cat-shelter",
    name: "Forged Steel Tent Stakes (6-Pack)",
    description: "Heavy-duty 28 cm forged stakes that bite cleanly into volcanic soil.",
    price: 3200,
    pictures: ["/pictures/shelter.svg"],
    stock: 18,
    day: 28,
  },
  {
    id: "prod-ground-sheet",
    categoryId: "cat-shelter",
    name: "Tyvek Ground Sheet",
    description: "Lightweight waterproof footprint sized for 2-person tents.",
    price: 2900,
    pictures: ["/pictures/shelter.svg"],
    stock: 14,
    day: 27,
  },
  {
    id: "prod-tent-pole-repair",
    categoryId: "cat-shelter",
    name: "Aluminum Pole Repair Splint",
    description: "Emergency anodized sleeve for quick field repairs on 9 mm tent poles.",
    price: 850,
    pictures: [],
    stock: 20,
    day: 26,
  },
  {
    id: "prod-kawaguchi-stove",
    categoryId: "cat-cooking",
    name: "Kawaguchi Compact Gas Stove",
    description: "Folding micro-regulator burner that holds steady output in chilly dawn air.",
    price: 7800,
    pictures: ["/pictures/cooking.svg", "/pictures/campfire-detail.svg"],
    stock: 9,
    day: 25,
  },
  {
    id: "prod-cast-iron-skillet",
    categoryId: "cat-cooking",
    name: "Cast Iron Camp Skillet 18cm",
    description: "Pre-seasoned thick iron pan sized for solo breakfasts over coals.",
    price: 4600,
    pictures: ["/pictures/cooking.svg"],
    stock: 5,
    day: 24,
  },
  {
    id: "prod-titanium-kettle",
    categoryId: "cat-cooking",
    name: "Titanium Pour-Over Kettle",
    description: "700 ml ultralight kettle with a precision spout for morning camp coffee.",
    price: 6200,
    pictures: ["/pictures/cooking.svg"],
    stock: 0,
    day: 23,
  },
  {
    id: "prod-folding-spork",
    categoryId: "cat-cooking",
    name: "Folding Titanium Spork",
    description: "Locking wire-handle spork that nests inside a 450 ml mug.",
    price: 1200,
    pictures: ["/pictures/cooking.svg"],
    stock: 24,
    day: 22,
  },
  {
    id: "prod-coffee-dripper",
    categoryId: "cat-cooking",
    name: "Stainless Wire Coffee Dripper",
    description: "Collapsible cone dripper compatible with standard V01 paper filters.",
    price: 1950,
    pictures: ["/pictures/cooking.svg"],
    stock: 15,
    day: 21,
  },
  {
    id: "prod-insulated-bottle",
    categoryId: "cat-cooking",
    name: "Vacuum Insulated Bottle 750ml",
    description: "Double-wall stainless bottle that keeps tea hot through frosty mornings.",
    price: 4200,
    pictures: ["/pictures/cooking.svg"],
    stock: 11,
    day: 20,
  },
  {
    id: "prod-windscreen",
    categoryId: "cat-cooking",
    name: "Folding Aluminum Windscreen",
    description: "Eight-panel anodized shield that cuts fuel consumption in gusty camps.",
    price: 1650,
    pictures: ["/pictures/cooking.svg"],
    stock: 17,
    day: 19,
  },
  {
    id: "prod-down-sleeping-bag",
    categoryId: "cat-sleeping",
    name: "Hoshizora 600 Down Sleeping Bag",
    description: "Three-season 750-fill down mummy bag rated down to -2 C.",
    price: 34000,
    pictures: ["/pictures/sleeping.svg", "/pictures/campfire-detail.svg"],
    stock: 4,
    day: 18,
  },
  {
    id: "prod-insulated-pad",
    categoryId: "cat-sleeping",
    name: "R-4.2 Insulated Air Pad",
    description: "Quiet baffled air mattress that packs to the size of a water bottle.",
    price: 18900,
    pictures: ["/pictures/sleeping.svg"],
    stock: 7,
    day: 17,
  },
  {
    id: "prod-foam-pad",
    categoryId: "cat-sleeping",
    name: "Closed-Cell Accordion Mat",
    description: "Indestructible dimpled foam pad for sitting by the fire or layering in winter.",
    price: 4800,
    pictures: ["/pictures/sleeping.svg"],
    stock: 12,
    day: 16,
  },
  {
    id: "prod-camp-pillow",
    categoryId: "cat-sleeping",
    name: "Brushed-Cotton Inflatable Pillow",
    description: "Ergonomic camp pillow with a removable washable cover.",
    price: 3100,
    pictures: ["/pictures/sleeping.svg"],
    stock: 16,
    day: 15,
  },
  {
    id: "prod-silk-liner",
    categoryId: "cat-sleeping",
    name: "Silk Sleeping Bag Liner",
    description: "Adds warmth on cool nights and keeps your down bag clean.",
    price: 7400,
    pictures: ["/pictures/sleeping.svg"],
    stock: 9,
    day: 14,
  },
  {
    id: "prod-wool-blanket",
    categoryId: "cat-sleeping",
    name: "Lakeside Wool Camp Blanket",
    description: "Heavy woven wool throw for stargazing around the campfire.",
    price: 11200,
    pictures: ["/pictures/sleeping.svg"],
    stock: 0,
    day: 13,
  },
  {
    id: "prod-led-lantern",
    categoryId: "cat-lighting",
    name: "Warm-Glow Rechargeable Lantern",
    description: "Stepless dimming 2700K LED lantern with brass-tone bail handle.",
    price: 5800,
    pictures: ["/pictures/lighting.svg"],
    stock: 13,
    day: 12,
  },
  {
    id: "prod-trail-headlamp",
    categoryId: "cat-lighting",
    name: "Trail 350 USB Headlamp",
    description: "Weather-sealed 350-lumen headlamp with dedicated red night-vision mode.",
    price: 4900,
    pictures: ["/pictures/lighting.svg"],
    stock: 19,
    day: 11,
  },
  {
    id: "prod-mini-beacon",
    categoryId: "cat-lighting",
    name: "Pocket Tent Beacon",
    description: "45 g clip-on LED light for illuminating tent vestibules.",
    price: 2100,
    pictures: ["/pictures/lighting.svg"],
    stock: 22,
    day: 10,
  },
  {
    id: "prod-lantern-stand",
    categoryId: "cat-lighting",
    name: "Telescoping Aluminum Lantern Pole",
    description: "Ground-spike hanger that lifts camp lighting above the table.",
    price: 3600,
    pictures: ["/pictures/lighting.svg"],
    stock: 2,
    day: 9,
  },
  {
    id: "prod-string-lights",
    categoryId: "cat-lighting",
    name: "Solar Camp String Lights",
    description: "3-meter weatherproof fairy lights powered by a pocket solar battery.",
    price: 3400,
    pictures: ["/pictures/lighting.svg"],
    stock: 10,
    day: 8,
  },
  {
    id: "prod-candle-lantern",
    categoryId: "cat-lighting",
    name: "Brass Collapsible Candle Lantern",
    description: "Classic spring-fed beeswax candle lantern with borosilicate glass.",
    price: 5400,
    pictures: ["/pictures/lighting.svg"],
    stock: 6,
    day: 7,
  },
  {
    id: "prod-ridge-pack-45",
    categoryId: "cat-packs",
    name: "Ridge 45L Overnight Pack",
    description: "Frameless-capable 45-liter pack with stretch mesh front pocket.",
    price: 26500,
    pictures: ["/pictures/packs.svg"],
    stock: 7,
    day: 6,
  },
  {
    id: "prod-daypack-22",
    categoryId: "cat-packs",
    name: "Saiko 22L Daypack",
    description: "Clean-lined daypack for lake loops and summit scrambles.",
    price: 12800,
    pictures: ["/pictures/packs.svg"],
    stock: 11,
    day: 5,
  },
  {
    id: "prod-dry-sack-15",
    categoryId: "cat-packs",
    name: "Seam-Taped Dry Sack 15L",
    description: "Roll-top silnylon sack that keeps spare layers dry in heavy rain.",
    price: 2200,
    pictures: ["/pictures/packs.svg"],
    stock: 25,
    day: 4,
  },
  {
    id: "prod-gear-tote",
    categoryId: "cat-packs",
    name: "Waxed Canvas Gear Tote",
    description: "Stand-up 35-liter camp tote for firewood, stakes, and kitchen tools.",
    price: 6800,
    pictures: ["/pictures/packs.svg"],
    stock: 8,
    day: 3,
  },
  {
    id: "prod-hip-pouch",
    categoryId: "cat-packs",
    name: "Trail Map Sacoche",
    description: "Slim crossbody pouch for compass, phone, and trail snacks.",
    price: 3900,
    pictures: ["/pictures/packs.svg"],
    stock: 14,
    day: 2,
  },
  {
    id: "prod-compression-sack",
    categoryId: "cat-packs",
    name: "Four-Strap Compression Sack",
    description: "Shrinks bulky sleeping bags by up to forty percent inside your pack.",
    price: 2600,
    pictures: ["/pictures/packs.svg"],
    stock: 15,
    day: 1,
  },
];

const PRODUCT_WEATHER_METADATA: Record<string, { weatherTags: string[]; tempRatingC: number | null }> = {
  "prod-titanium-mug": { weatherTags: ["clear-day", "cold-night"], tempRatingC: null },
  "prod-fuji-dome-tent": { weatherTags: ["rain", "wind"], tempRatingC: null },
  "prod-motoko-tarp": { weatherTags: ["rain", "clear-day"], tempRatingC: null },
  "prod-solo-bivy": { weatherTags: ["rain", "wind"], tempRatingC: 0 },
  "prod-forged-stakes": { weatherTags: ["wind"], tempRatingC: null },
  "prod-ground-sheet": { weatherTags: ["rain"], tempRatingC: null },
  "prod-kawaguchi-stove": { weatherTags: ["cold-night", "wind"], tempRatingC: -5 },
  "prod-cast-iron-skillet": { weatherTags: ["clear-day"], tempRatingC: null },
  "prod-coffee-dripper": { weatherTags: ["clear-day"], tempRatingC: null },
  "prod-insulated-bottle": { weatherTags: ["cold-night"], tempRatingC: 0 },
  "prod-windscreen": { weatherTags: ["wind"], tempRatingC: null },
  "prod-down-sleeping-bag": { weatherTags: ["cold-night", "stargazing"], tempRatingC: -2 },
  "prod-insulated-pad": { weatherTags: ["cold-night"], tempRatingC: -5 },
  "prod-foam-pad": { weatherTags: ["cold-night", "clear-day"], tempRatingC: 5 },
  "prod-silk-liner": { weatherTags: ["cold-night"], tempRatingC: 5 },
  "prod-wool-blanket": { weatherTags: ["stargazing", "cold-night"], tempRatingC: 8 },
  "prod-led-lantern": { weatherTags: ["stargazing", "clear-day"], tempRatingC: null },
  "prod-trail-headlamp": { weatherTags: ["stargazing", "rain", "cold-night"], tempRatingC: null },
  "prod-mini-beacon": { weatherTags: ["stargazing"], tempRatingC: null },
  "prod-string-lights": { weatherTags: ["clear-day", "stargazing"], tempRatingC: null },
  "prod-candle-lantern": { weatherTags: ["stargazing", "wind"], tempRatingC: null },
  "prod-ridge-pack-45": { weatherTags: ["clear-day", "wind"], tempRatingC: null },
  "prod-daypack-22": { weatherTags: ["clear-day"], tempRatingC: null },
  "prod-dry-sack-15": { weatherTags: ["rain"], tempRatingC: null },
  "prod-gear-tote": { weatherTags: ["rain", "clear-day"], tempRatingC: null },
  "prod-hip-pouch": { weatherTags: ["clear-day"], tempRatingC: null },
};

const PRODUCT_3D_SPECS: Record<string, { weightGrams: number; packedVolumeMl: number }> = {
  "prod-titanium-mug": { weightGrams: 72, packedVolumeMl: 450 },
  "prod-fuji-dome-tent": { weightGrams: 2150, packedVolumeMl: 6500 },
  "prod-motoko-tarp": { weightGrams: 680, packedVolumeMl: 1800 },
  "prod-solo-bivy": { weightGrams: 490, packedVolumeMl: 1400 },
  "prod-forged-stakes": { weightGrams: 1080, packedVolumeMl: 650 },
  "prod-ground-sheet": { weightGrams: 210, packedVolumeMl: 450 },
  "prod-tent-pole-repair": { weightGrams: 24, packedVolumeMl: 40 },
  "prod-kawaguchi-stove": { weightGrams: 86, packedVolumeMl: 280 },
  "prod-cast-iron-skillet": { weightGrams: 1180, packedVolumeMl: 1200 },
  "prod-titanium-kettle": { weightGrams: 140, packedVolumeMl: 750 },
  "prod-folding-spork": { weightGrams: 17, packedVolumeMl: 25 },
  "prod-coffee-dripper": { weightGrams: 95, packedVolumeMl: 220 },
  "prod-insulated-bottle": { weightGrams: 360, packedVolumeMl: 850 },
  "prod-windscreen": { weightGrams: 195, packedVolumeMl: 320 },
  "prod-down-sleeping-bag": { weightGrams: 890, packedVolumeMl: 4200 },
  "prod-insulated-pad": { weightGrams: 430, packedVolumeMl: 1300 },
  "prod-foam-pad": { weightGrams: 410, packedVolumeMl: 6200 },
  "prod-camp-pillow": { weightGrams: 115, packedVolumeMl: 250 },
  "prod-silk-liner": { weightGrams: 135, packedVolumeMl: 380 },
  "prod-wool-blanket": { weightGrams: 1450, packedVolumeMl: 5500 },
  "prod-led-lantern": { weightGrams: 280, packedVolumeMl: 680 },
  "prod-trail-headlamp": { weightGrams: 78, packedVolumeMl: 160 },
  "prod-mini-beacon": { weightGrams: 45, packedVolumeMl: 85 },
  "prod-lantern-stand": { weightGrams: 310, packedVolumeMl: 520 },
  "prod-string-lights": { weightGrams: 165, packedVolumeMl: 360 },
  "prod-candle-lantern": { weightGrams: 245, packedVolumeMl: 420 },
  "prod-ridge-pack-45": { weightGrams: 1120, packedVolumeMl: 3500 },
  "prod-daypack-22": { weightGrams: 610, packedVolumeMl: 1900 },
  "prod-dry-sack-15": { weightGrams: 68, packedVolumeMl: 180 },
  "prod-gear-tote": { weightGrams: 690, packedVolumeMl: 2400 },
  "prod-hip-pouch": { weightGrams: 92, packedVolumeMl: 260 },
  "prod-compression-sack": { weightGrams: 84, packedVolumeMl: 150 },
};

const FLAT_LAYOUT_PRODUCTS = new Set([
  "prod-folding-spork",
  "prod-forged-stakes",
  "prod-ground-sheet",
  "prod-silk-liner",
]);

function renderPathsFor(productId: string): string[] {
  const thirdShot = FLAT_LAYOUT_PRODUCTS.has(productId) ? "top.webp" : "back.webp";
  return ["hero.webp", "alt.webp", thirdShot, "detail.webp"].map(
    (file) => `/pictures/renders/${productId}/${file}`,
  );
}

function spinPathsFor(productId: string): string[] {
  return Array.from(
    { length: 36 },
    (_, index) => `/pictures/spins/${productId}/frame-${String(index).padStart(2, "0")}.webp`,
  );
}

export function startingData(publicAddress: string): StartingData {
  const variants: StartingVariant[] = [];
  const stock: StartingStock[] = [];

  for (const item of SEED_PRODUCTS) {
    if (item.variants && item.variants.length > 0) {
      item.variants.forEach((v, position) => {
        variants.push({
          id: v.id,
          productId: item.id,
          sku: v.sku,
          label: v.label,
          price: v.price,
          onSale: true,
          position,
        });
        stock.push({ variantId: v.id, units: v.stock });
      });
    } else {
      variants.push({
        id: item.id,
        productId: item.id,
        sku: `HCS-${item.id.replace(/^prod-/, "").toUpperCase()}`,
        label: "Standard",
        price: item.price,
        onSale: true,
        position: 0,
      });
      stock.push({ variantId: item.id, units: item.stock });
    }
  }

  return {
    accounts: [
      {
        id: "acct-demo-customer",
        name: "Kenji Mori",
        email: "customer@demo.hoshizora.example",
        password: "lakeside-demo-1",
        role: "customer",
        savedAddress: null,
      },
      {
        id: "acct-demo-staff",
        name: "Hana Sato",
        email: "staff@demo.hoshizora.example",
        password: "campfire-demo-1",
        role: "staff",
        savedAddress: null,
      },
    ],
    categories: [
      { id: "cat-cooking", name: "Cooking" },
      { id: "cat-shelter", name: "Shelter" },
      { id: "cat-sleeping", name: "Sleeping" },
      { id: "cat-lighting", name: "Lighting" },
      { id: "cat-packs", name: "Packs" },
    ],
    products: SEED_PRODUCTS.map((item) => {
      const hasPictures = item.pictures.length > 0;
      const weatherMeta = PRODUCT_WEATHER_METADATA[item.id];
      const specMeta = PRODUCT_3D_SPECS[item.id];
      return {
        id: item.id,
        categoryId: item.categoryId,
        name: item.name,
        description: item.description,
        pictures: hasPictures
          ? renderPathsFor(item.id).map((path) => `${publicAddress}${path}`)
          : [],
        spinFrames: hasPictures
          ? spinPathsFor(item.id).map((path) => `${publicAddress}${path}`)
          : [],
        weatherTags: item.weatherTags ?? weatherMeta?.weatherTags ?? [],
        tempRatingC: item.tempRatingC !== undefined ? item.tempRatingC : (weatherMeta?.tempRatingC ?? null),
        modelUrl: item.modelUrl !== undefined ? item.modelUrl : (specMeta ? `/models/${item.id}.glb` : null),
        weightGrams: item.weightGrams !== undefined ? item.weightGrams : (specMeta?.weightGrams ?? null),
        packedVolumeMl: item.packedVolumeMl !== undefined ? item.packedVolumeMl : (specMeta?.packedVolumeMl ?? null),
        addedAt: new Date(Date.UTC(2026, 9, item.day, 0, 0, 0)),
      };
    }),
    variants,
    stock,
    carts: [],
    orders: [],
  };
}
