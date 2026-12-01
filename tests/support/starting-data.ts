// The parts of Demo's starting data that tests rely on, as GUIDE.md lists them.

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
  // Served by the store, so its address is PUBLIC_ADDRESS followed by this.
  picturePath: "/pictures/titanium-mug.jpg",
} as const;

export const FUNATSU_ADDRESS = {
  postcode: "401-0301",
  prefecture: "Yamanashi",
  city: "Fujikawaguchiko",
  street: "Funatsu 1-2-3",
  // SYS-52's way of writing an address.
  shown: "〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3",
} as const;
