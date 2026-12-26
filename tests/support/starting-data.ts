export const DEMO_CUSTOMER = {
  id: "acct-demo-customer",
  name: "Kenji Mori",
  email: "customer@demo.hoshizora.example",
  password: "lakeside-demo-1",
} as const;

export const DEMO_STAFF = {
  id: "acct-demo-staff",
  name: "Hana Sato",
  email: "staff@demo.hoshizora.example",
  password: "campfire-demo-1",
} as const;

export const COOKING = { id: "cat-cooking", name: "Cooking" } as const;

export const TITANIUM_MUG = {
  id: "prod-titanium-mug",
  name: "Titanium Mug",
  description: "A 450 ml titanium mug that weighs 70 g and can go straight on a stove.",
  price: "¥2,400",
  priceYen: 2400,
  stock: 10,
  picturePath: "/pictures/renders/prod-titanium-mug/hero.webp",
} as const;

export const FUNATSU_ADDRESS = {
  postcode: "401-0301",
  prefecture: "Yamanashi",
  city: "Fujikawaguchiko",
  street: "Funatsu 1-2-3",
  shown: "〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3",
} as const;
