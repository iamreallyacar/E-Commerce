import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { parseAddress, type AddressField } from "@/pages-support/address-entry";
import { shownAddress, yen } from "@/pages-support/showing";
import { requireCheckoutCustomer } from "../checkout-guard";
import { PayForm } from "./pay-form";

interface ReviewPageProps {
  searchParams: Promise<Partial<Record<AddressField, string | string[]>>>;
}

export default function ReviewPage({ searchParams }: ReviewPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <ReviewContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ReviewContent({ searchParams }: ReviewPageProps) {
  const guard = await requireCheckoutCustomer();
  if (!guard.ok) {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>
      </div>
    );
  }
  const { cart } = guard;

  const parsed = parseAddress(await searchParams);
  if (!parsed.ok) {
    redirect("/checkout");
  }

  const addressParams = new URLSearchParams({
    postcode: parsed.address.postcode,
    prefecture: parsed.address.prefecture,
    city: parsed.address.city,
    street: parsed.address.street,
  });
  if (parsed.address.building !== null) {
    addressParams.set("building", parsed.address.building);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">Review order</h1>
      <ul className="brand-card divide-y divide-border-subtle">
        {cart.lines.map((line) => (
          <li key={line.variantId} className="flex flex-wrap items-baseline justify-between gap-2 p-4 sm:px-5">
            <div>
              <p className="font-semibold text-foreground">{line.name}</p>
              {(line.variantLabel || line.sku) && (
                <p className="text-sm text-ink-muted">
                  {line.variantLabel}
                  {line.sku ? ` · SKU: ${line.sku}` : ""}
                </p>
              )}
              <p className="tabular-nums text-sm text-ink-muted">
                {yen(line.price)} × {String(line.quantity)}
              </p>
            </div>
            <p className="tabular-nums font-semibold text-foreground">{yen(line.lineTotal)}</p>
          </li>
        ))}
      </ul>

      <div className="brand-card space-y-4 p-5">
        <div className="flex items-baseline justify-between border-b border-border-subtle pb-4">
          <span className="text-sm font-medium text-ink-muted">Order total</span>
          <p className="tabular-nums text-xl font-semibold text-foreground">Total {yen(cart.subtotal)}</p>
        </div>
        <div>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Shipping address
          </h2>
          <p className="text-sm text-foreground">{shownAddress(parsed.address)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <PayForm address={parsed.address} />
        <Link href={`/checkout?${addressParams.toString()}`} className="brand-link text-sm font-medium">
          Change address
        </Link>
        <Link href="/cart" className="brand-link text-sm font-medium">
          Back to cart
        </Link>
      </div>
    </div>
  );
}
