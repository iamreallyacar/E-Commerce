import type { VariantNumbers } from "@/stock";

export function numbersFor(numbers: Map<string, VariantNumbers>, variantId: string): VariantNumbers {
  const variantNumbers = numbers.get(variantId);
  if (variantNumbers === undefined) {
    throw new Error(`Stock gave no numbers for variant ${variantId}`);
  }
  return variantNumbers;
}
