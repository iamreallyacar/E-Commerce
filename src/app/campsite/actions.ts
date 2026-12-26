"use server";

import { cookies } from "next/headers";
import { checkVariantForCart, normalizeVisitorLines, type CartLineInput } from "@/cart";
import { variantsForCart, type CartVariant } from "@/catalogue";
import { database, inTransaction, now, settings } from "@/environment";
import {
  parseVisitorCartCookie,
  serializeVisitorCartCookie,
  VISITOR_CART_COOKIE_NAME,
  visitorCartCookieOptions,
} from "@/pages-support/visitor-cart-cookie";
import { whoIsAsking } from "@/pages-support/who-is-asking";

const ADD_CAMPSITE_TIME_LIMIT_MS = 10_000;
const MAX_CAMPSITE_CART_LINES = 64;
const MAX_CAMPSITE_LINE_QUANTITY = 99;

export interface CampsiteCartRequestLine {
  variantId: string;
  quantity: number;
}

export interface CampsiteCartAddedEntry {
  variantId: string;
  label: string;
  quantity: number;
}

export interface CampsiteCartSkippedEntry {
  variantId: string;
  label: string;
  quantity: number;
  reason: string;
}

export interface AddCampsiteToCartResult {
  ok: boolean;
  error: string | null;
  added: CampsiteCartAddedEntry[];
  skipped: CampsiteCartSkippedEntry[];
  totalAddedUnits: number;
  totalSkippedUnits: number;
}

function mergeRequestedLines(input: unknown): { ok: true; lines: CartLineInput[] } | { ok: false; error: string } {
  if (!Array.isArray(input)) {
    return { ok: false, error: "Invalid campsite cart request." };
  }
  if (input.length > MAX_CAMPSITE_CART_LINES) {
    return { ok: false, error: `You can add at most ${String(MAX_CAMPSITE_CART_LINES)} campsite items at once.` };
  }
  const merged = new Map<string, number>();
  for (const rawLine of input) {
    if (typeof rawLine !== "object" || rawLine === null) {
      return { ok: false, error: "Invalid campsite cart item." };
    }
    const line = rawLine as Partial<CampsiteCartRequestLine>;
    if (typeof line.variantId !== "string") continue;
    const variantId = line.variantId.trim();
    if (
      variantId === "" ||
      variantId.length > 100 ||
      !Number.isInteger(line.quantity) ||
      (line.quantity ?? 0) < 1 ||
      (line.quantity ?? 0) > MAX_CAMPSITE_LINE_QUANTITY
    ) {
      continue;
    }
    const qty = line.quantity as number;
    merged.set(variantId, Math.min(MAX_CAMPSITE_LINE_QUANTITY, (merged.get(variantId) ?? 0) + qty));
  }
  const lines = [...merged.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([variantId, quantity]) => ({ variantId, quantity }));
  return { ok: true, lines };
}

function formatVariantLabel(
  variantId: string,
  infoById: ReadonlyMap<string, CartVariant>,
): string {
  const info = infoById.get(variantId);
  if (!info || !info.exists) return variantId;
  return info.variantLabel === "Default" ? info.productName : `${info.productName} (${info.variantLabel})`;
}

export async function addCampsiteToCart(
  rawLines: CampsiteCartRequestLine[],
): Promise<AddCampsiteToCartResult> {
  const viewer = await whoIsAsking();
  if (viewer !== null && viewer.role !== "customer") {
    return {
      ok: false,
      error: "Staff accounts cannot shop or add items to a cart.",
      added: [],
      skipped: [],
      totalAddedUnits: 0,
      totalSkippedUnits: 0,
    };
  }

  const parsedLines = mergeRequestedLines(rawLines);
  if (!parsedLines.ok) {
    return {
      ok: false,
      error: parsedLines.error,
      added: [],
      skipped: [],
      totalAddedUnits: 0,
      totalSkippedUnits: 0,
    };
  }
  const requested = parsedLines.lines;
  if (requested.length === 0) {
    return {
      ok: false,
      error: "Add at least one item to your campsite before adding to cart.",
      added: [],
      skipped: [],
      totalAddedUnits: 0,
      totalSkippedUnits: 0,
    };
  }

  const requestedVariantIds = requested.map((line) => line.variantId);
  const added: CampsiteCartAddedEntry[] = [];
  const skipped: CampsiteCartSkippedEntry[] = [];
  let totalAddedUnits = 0;
  let totalSkippedUnits = 0;

  if (viewer === null) {
    const db = database();
    const cookieStore = await cookies();
    const currentLines = normalizeVisitorLines(
      parseVisitorCartCookie(cookieStore.get(VISITOR_CART_COOKIE_NAME)?.value),
    );
    const currentByVariant = new Map(currentLines.map((line) => [line.variantId, line.quantity]));
    const variantsInfo = await variantsForCart(db, requestedVariantIds);
    const nextByVariant = new Map(currentByVariant);

    for (const line of requested) {
      const label = formatVariantLabel(line.variantId, variantsInfo);
      const check = await checkVariantForCart(db, line.variantId, null, false);
      if (!check.ok) {
        skipped.push({
          variantId: line.variantId,
          label,
          quantity: line.quantity,
          reason: "No longer available",
        });
        totalSkippedUnits += line.quantity;
        continue;
      }

      const existingQty = nextByVariant.get(line.variantId) ?? 0;
      const room = Math.max(0, check.available - existingQty);
      const toAdd = Math.min(line.quantity, room);
      const remainder = line.quantity - toAdd;

      if (toAdd > 0) {
        nextByVariant.set(line.variantId, existingQty + toAdd);
        added.push({ variantId: line.variantId, label, quantity: toAdd });
        totalAddedUnits += toAdd;
      }
      if (remainder > 0) {
        const reason =
          room === 0
            ? existingQty > 0
              ? `Already at stock limit (${String(check.available)}) in cart`
              : "Out of stock"
            : `Only ${String(toAdd)} more available (stock limit ${String(check.available)})`;
        skipped.push({ variantId: line.variantId, label, quantity: remainder, reason });
        totalSkippedUnits += remainder;
      }
    }

    if (totalAddedUnits > 0) {
      const nextLines = [...nextByVariant.entries()].map(([variantId, quantity]) => ({
        variantId,
        quantity,
      }));
      cookieStore.set(
        VISITOR_CART_COOKIE_NAME,
        serializeVisitorCartCookie(nextLines),
        visitorCartCookieOptions(settings().publicAddress),
      );
    }

    return {
      ok: totalAddedUnits > 0,
      error: totalAddedUnits === 0 ? "No placed items could be added to your cart." : null,
      added,
      skipped,
      totalAddedUnits,
      totalSkippedUnits,
    };
  }

  return inTransaction(
    async (transaction) => {
      await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('cart:' || ${viewer.id}))`;
      const variantsInfo = await variantsForCart(transaction, requestedVariantIds);
      const existingRows = await transaction.cartLine.findMany({
        where: { customerId: viewer.id, variantId: { in: requestedVariantIds } },
        select: { variantId: true, quantity: true },
      });
      const existingByVariant = new Map(existingRows.map((row) => [row.variantId, row.quantity]));
      const addedAt = now();

      for (const line of requested) {
        const label = formatVariantLabel(line.variantId, variantsInfo);
        const check = await checkVariantForCart(transaction, line.variantId, viewer.id, true);
        if (!check.ok) {
          skipped.push({
            variantId: line.variantId,
            label,
            quantity: line.quantity,
            reason: "No longer available",
          });
          totalSkippedUnits += line.quantity;
          continue;
        }

        const existingQty = existingByVariant.get(line.variantId) ?? 0;
        const room = Math.max(0, check.available - existingQty);
        const toAdd = Math.min(line.quantity, room);
        const remainder = line.quantity - toAdd;

        if (toAdd > 0) {
          const nextQuantity = existingQty + toAdd;
          if (existingQty === 0) {
            await transaction.cartLine.create({
              data: { customerId: viewer.id, variantId: line.variantId, quantity: nextQuantity, addedAt },
            });
          } else {
            await transaction.cartLine.update({
              where: { customerId_variantId: { customerId: viewer.id, variantId: line.variantId } },
              data: { quantity: nextQuantity },
            });
          }
          existingByVariant.set(line.variantId, nextQuantity);
          added.push({ variantId: line.variantId, label, quantity: toAdd });
          totalAddedUnits += toAdd;
        }
        if (remainder > 0) {
          const reason =
            room === 0
              ? existingQty > 0
                ? `Already at stock limit (${String(check.available)}) in cart`
                : "Out of stock"
              : `Only ${String(toAdd)} more available (stock limit ${String(check.available)})`;
          skipped.push({ variantId: line.variantId, label, quantity: remainder, reason });
          totalSkippedUnits += remainder;
        }
      }

      return {
        ok: totalAddedUnits > 0,
        error: totalAddedUnits === 0 ? "No placed items could be added to your cart." : null,
        added,
        skipped,
        totalAddedUnits,
        totalSkippedUnits,
      };
    },
    { timeLimitMs: ADD_CAMPSITE_TIME_LIMIT_MS },
  );
}
