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
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <CartContent />
      </Suspense>
    </main>
  );
}

async function CartContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer !== null && viewer.role !== "customer") {
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }

  const cart =
    viewer === null
      ? await visitorCart(parseVisitorCartCookie((await cookies()).get(VISITOR_CART_COOKIE_NAME)?.value))
      : await customerCart(viewer.id);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Cart</h1>
      {cart.lines.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <ul className="divide-y divide-stone-300 border-y border-stone-300">
            {cart.lines.map((line) => (
              <li key={line.variantId} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div>
                  <p className="font-medium">{line.name || line.variantId}</p>
                  {(line.variantLabel || line.sku) && (
                    <p className="text-sm text-stone-600">
                      {line.variantLabel}
                      {line.sku ? ` · SKU: ${line.sku}` : ""}
                    </p>
                  )}
                  <p className="text-sm text-stone-600">
                    {yen(line.price)} × {String(line.quantity)}
                  </p>
                  {line.problem !== null && <p className="text-sm text-red-700">{problemText(line.problem)}</p>}
                  <CartLineControls
                    variantId={line.variantId}
                    label={line.name ? `${line.name} (${line.variantLabel})` : line.variantId}
                    quantity={line.quantity}
                  />
                </div>
                <p className="font-medium">{yen(line.lineTotal)}</p>
              </li>
            ))}
          </ul>
          <p className="text-xl font-semibold">Subtotal {yen(cart.subtotal)}</p>
          {cart.canCheckOut && (
            <form action="/checkout" method="get">
              <button type="submit" className="rounded bg-stone-800 px-4 py-2 text-white">
                Check out
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
