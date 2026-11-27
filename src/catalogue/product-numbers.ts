import type { ProductNumbers } from "@/stock";

/** The numbers Stock gave for one product, which it gives for every id asked for (CON-7). */
export function numbersFor(numbers: Map<string, ProductNumbers>, productId: string): ProductNumbers {
  const productNumbers = numbers.get(productId);
  if (productNumbers === undefined) {
    throw new Error(`Stock gave no numbers for product ${productId}`);
  }
  return productNumbers;
}
