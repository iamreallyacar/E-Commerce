// The parts of Demo's starting data that system tests rely on, as GUIDE.md lists them.

export const DEMO_CUSTOMER = {
  name: "Kenji Mori",
  email: "customer@demo.hoshizora.example",
  password: "lakeside-demo-1",
} as const;

export const TITANIUM_MUG = { name: "Titanium Mug", price: "¥2,400" } as const;

export const FUNATSU_ADDRESS = {
  postcode: "401-0301",
  prefecture: "Yamanashi",
  city: "Fujikawaguchiko",
  street: "Funatsu 1-2-3",
  // SYS-52's way of writing an address.
  shown: "〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3",
} as const;
