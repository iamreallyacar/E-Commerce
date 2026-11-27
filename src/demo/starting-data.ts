import type { StartingCategory, StartingProduct } from "@/catalogue";
import type { StartingStock } from "@/stock";

export interface StartingData {
  categories: StartingCategory[];
  products: StartingProduct[];
  stock: StartingStock[];
}

/**
 * The data every setup and reset puts back. Ids are fixed so a visitor's cart still finds a starting
 * product after a reset, and pictures are the store's own files on its own address (Starting
 * pictures in Design rules in ARCHITECTURE.md).
 */
export function startingData(publicAddress: string): StartingData {
  return {
    categories: [{ id: "cat-cooking", name: "Cooking" }],
    products: [
      {
        id: "prod-titanium-mug",
        categoryId: "cat-cooking",
        name: "Titanium Mug",
        description: "A 450 ml titanium mug that weighs 70 g and can go straight on a stove.",
        price: 2400,
        pictures: [`${publicAddress}/pictures/titanium-mug.jpg`],
        // Fixed, so the list's newest-first order is the same after every reset.
        addedAt: new Date("2026-11-01T09:00:00+09:00"),
      },
    ],
    stock: [{ productId: "prod-titanium-mug", units: 10 }],
  };
}
