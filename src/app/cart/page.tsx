import Link from "next/link";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { customerCart, visitorCart, type LineProblem } from "@/cart";
import { yen } from "@/pages-support/showing";
import { parseVisitorCartCookie, VISITOR_CART_COOKIE_NAME } from "@/pages-support/visitor-cart-cookie";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { CartLineControls } from "./cart-line-controls";

function problemText(problem: LineProblem): string {
  switch (problem.kind) {
    case "only-available":
      return `Only ${String(problem.available)} available.`;
    case "out-of-stock":
      return "Out of stock.";
    case "no-longer-available":
      return "No longer available.";
  }
}

export default function CartPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <CartContent />
      </Suspense>
    </main>
  );
}

async function CartContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer !== null && viewer.role !== "customer") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>
      </div>
    );
  }

  const cart =
    viewer === null
      ? await visitorCart(parseVisitorCartCookie((await cookies()).get(VISITOR_CART_COOKIE_NAME)?.value))
      : await customerCart(viewer.id);

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold sm:text-3xl">Cart</h1>
      {cart.lines.length === 0 ? (
        <div className="brand-card p-8 text-center">
          <p className="text-ink-muted">Your cart is empty.</p>
          <p className="mt-4">
            <Link href="/" className="brand-btn-primary">
              Browse catalogue
            </Link>
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <ul className="brand-card divide-y divide-border-subtle">
            {cart.lines.map((line) => (
              <li key={line.variantId} className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">{line.name || line.variantId}</p>
                  {(line.variantLabel || line.sku) && (
                    <p className="text-sm text-ink-muted">
                      {line.variantLabel}
                      {line.sku ? ` · SKU: ${line.sku}` : ""}
                    </p>
                  )}
                  <p className="tabular-nums text-sm text-ink-muted">
                    {yen(line.price)} × {String(line.quantity)}
                  </p>
                  {line.problem !== null && (
                    <p className="text-sm font-medium text-danger">{problemText(line.problem)}</p>
                  )}
                  <CartLineControls
                    variantId={line.variantId}
                    label={line.name ? `${line.name} (${line.variantLabel})` : line.variantId}
                    quantity={line.quantity}
                  />
                </div>
                <p className="tabular-nums text-base font-semibold text-foreground">{yen(line.lineTotal)}</p>
              </li>
            ))}
          </ul>

          <div className="brand-card flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="tabular-nums text-xl font-semibold text-foreground">
              Subtotal {yen(cart.subtotal)}
            </p>
            {cart.canCheckOut && (
              <form action="/checkout" method="get">
                <button type="submit" className="brand-btn-primary px-6 py-2.5">
                  Check out
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
