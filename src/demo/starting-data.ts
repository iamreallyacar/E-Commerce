import type { StartingAccount } from "@/accounts";
import type { StartingCart } from "@/cart";
import type { StartingCategory, StartingProduct } from "@/catalogue";
import type { StartingOrder } from "@/orders";
import type { StartingStock } from "@/stock";

export interface StartingData {
  accounts: StartingAccount[];
  categories: StartingCategory[];
  products: StartingProduct[];
  stock: StartingStock[];
  carts: StartingCart[];
  orders: StartingOrder[];
}

export function startingData(publicAddress: string): StartingData {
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
    categories: [{ id: "cat-cooking", name: "Cooking" }],
    products: [
      {
        id: "prod-titanium-mug",
        categoryId: "cat-cooking",
        name: "Titanium Mug",
        description: "A 450 ml titanium mug that weighs 70 g and can go straight on a stove.",
        price: 2400,
        pictures: [`${publicAddress}/pictures/titanium-mug.jpg`],
        addedAt: new Date("2026-11-01T09:00:00+09:00"),
      },
    ],
    stock: [{ productId: "prod-titanium-mug", units: 10 }],
    carts: [],
    orders: [],
  };
}
