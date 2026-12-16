import type { ProductNumbers } from "@/stock";

export function numbersFor(numbers: Map<string, ProductNumbers>, productId: string): ProductNumbers {
  const productNumbers = numbers.get(productId);
  if (productNumbers === undefined) {
    throw new Error(`Stock gave no numbers for product ${productId}`);
  }
  return productNumbers;
}
