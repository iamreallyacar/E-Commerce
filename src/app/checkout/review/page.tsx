import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { customerCart } from "@/cart";
import { parseAddress, type AddressField } from "@/pages-support/address-entry";
import { shownAddress, yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { PayForm } from "./pay-form";

interface ReviewPageProps {
  searchParams: Promise<Partial<Record<AddressField, string | string[]>>>;
}

export default function ReviewPage({ searchParams }: ReviewPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <ReviewContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ReviewContent({ searchParams }: ReviewPageProps) {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Fcheckout");
  }
  if (viewer.role !== "customer") {
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }

  const cart = await customerCart(viewer.id);
  if (!cart.canCheckOut) {
    redirect("/cart");
  }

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
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Review order</h1>
      <ul className="divide-y divide-stone-300 border-y border-stone-300">
        {cart.lines.map((line) => (
          <li key={line.productId} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <div>
              <p className="font-medium">{line.name}</p>
              <p className="text-sm text-stone-600">
                {yen(line.price)} × {String(line.quantity)}
              </p>
            </div>
            <p className="font-medium">{yen(line.lineTotal)}</p>
          </li>
        ))}
      </ul>
      <p className="text-xl font-semibold">Total {yen(cart.subtotal)}</p>
      <div>
        <h2 className="mb-1 text-sm font-semibold text-stone-600">Shipping address</h2>
        <p>{shownAddress(parsed.address)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <PayForm address={parsed.address} />
        <Link href={`/checkout?${addressParams.toString()}`} className="underline">
          Change address
        </Link>
        <Link href="/cart" className="underline">
          Back to cart
        </Link>
      </div>
    </div>
  );
}
