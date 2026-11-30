import type { CartProduct } from "@/catalogue";

export const MAX_CHECKOUT_SUBTOTAL_YEN = 99_999_999;

export type LineProblem =
  | { kind: "only-available"; available: number }
  | { kind: "no-longer-available" }
  | { kind: "out-of-stock" };

export interface CheckedLine {
  productId: string;
  name: string;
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

/** Builds the checked cart from cart lines, Catalogue products (CON-8), and Stock available counts (CON-9). */
export function checkCart(
  lines: { productId: string; quantity: number }[],
  products: Map<string, CartProduct>,
  available: Map<string, number>,
): CheckedCart {
  const checkedLines: CheckedLine[] = [];
  let subtotal = 0;
  let hasProblem = false;

  for (const line of lines) {
    const product = products.get(line.productId);
    if (product === undefined) {
      throw new Error(`Missing product details for ${line.productId}`);
    }
    const availableCount = available.get(line.productId);
    if (availableCount === undefined) {
      throw new Error(`Missing available count for ${line.productId}`);
    }

    if (!product.exists) {
      hasProblem = true;
      checkedLines.push({
        productId: line.productId,
        name: "",
        price: 0,
        quantity: line.quantity,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      });
      continue;
    }

    if (!product.onSale) {
      hasProblem = true;
      checkedLines.push({
        productId: line.productId,
        name: product.name,
        price: product.price,
        quantity: line.quantity,
        lineTotal: 0,
        problem: { kind: "no-longer-available" },
      });
      continue;
    }

    const lineTotal = product.price * line.quantity;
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
      productId: line.productId,
      name: product.name,
      price: product.price,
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
