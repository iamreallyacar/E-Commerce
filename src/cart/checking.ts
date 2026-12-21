import type { CartVariant } from "@/catalogue";

export const MAX_CHECKOUT_SUBTOTAL_YEN = 99_999_999;

export type LineProblem =
  | { kind: "only-available"; available: number }
  | { kind: "no-longer-available" }
  | { kind: "out-of-stock" };

export interface CheckedLine {
  productId: string;
  variantId: string;
  name: string;
  variantLabel: string;
  sku: string;
  price: number;
  quantity: number;
  lineTotal: number;
  problem: LineProblem | null;
}

export interface CheckedCart {
  lines: CheckedLine[];
  subtotal: number;
  canCheckOut: boolean;
}

export function checkCart(
  lines: { variantId: string; quantity: number }[],
  variants: Map<string, CartVariant>,
  available: Map<string, number>,
): CheckedCart {
  const checkedLines: CheckedLine[] = [];
  let subtotal = 0;
  let hasProblem = false;

  for (const line of lines) {
    const variant = variants.get(line.variantId);
    if (variant === undefined) {
      throw new Error(`Missing variant details for ${line.variantId}`);
    }
    const availableCount = available.get(line.variantId);
    if (availableCount === undefined) {
      throw new Error(`Missing available count for ${line.variantId}`);
    }

    if (!variant.exists) {
      hasProblem = true;
      checkedLines.push({
        productId: "",
        variantId: line.variantId,
        name: "",
        variantLabel: "",
        sku: "",
        price: 0,
        quantity: line.quantity,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      });
      continue;
    }

    if (!variant.onSale) {
      hasProblem = true;
      checkedLines.push({
        productId: variant.productId,
        variantId: line.variantId,
        name: variant.productName,
        variantLabel: variant.variantLabel,
        sku: variant.sku,
        price: variant.price,
        quantity: line.quantity,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      });
      continue;
    }

    const lineTotal = variant.price * line.quantity;
    subtotal += lineTotal;
    let problem: LineProblem | null = null;
    if (availableCount === 0) {
      problem = { kind: "out-of-stock" };
      hasProblem = true;
    } else if (line.quantity > availableCount) {
      problem = { kind: "only-available", available: availableCount };
      hasProblem = true;
    }

    checkedLines.push({
      productId: variant.productId,
      variantId: line.variantId,
      name: variant.productName,
      variantLabel: variant.variantLabel,
      sku: variant.sku,
      price: variant.price,
      quantity: line.quantity,
      lineTotal,
      problem,
    });
  }

  return {
    lines: checkedLines,
    subtotal,
    canCheckOut: checkedLines.length > 0 && !hasProblem && subtotal <= MAX_CHECKOUT_SUBTOTAL_YEN,
  };
}
