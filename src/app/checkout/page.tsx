import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { customerCart } from "@/cart";
import type { AddressFieldValues } from "@/pages-support/address-entry";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { AddressForm } from "./address-form";

interface CheckoutPageProps {
  searchParams: Promise<Partial<AddressFieldValues>>;
}

export default function CheckoutPage({ searchParams }: CheckoutPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <CheckoutAddressContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CheckoutAddressContent({ searchParams }: CheckoutPageProps) {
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

  const params = await searchParams;
  const hasSearchAddress =
    params.postcode !== undefined ||
    params.prefecture !== undefined ||
    params.city !== undefined ||
    params.street !== undefined ||
    params.building !== undefined;

  const initialValues: AddressFieldValues = hasSearchAddress
    ? {
        postcode: params.postcode ?? "",
        prefecture: params.prefecture ?? "",
        city: params.city ?? "",
        street: params.street ?? "",
        building: params.building ?? "",
      }
    : {
        postcode: viewer.savedAddress?.postcode ?? "",
        prefecture: viewer.savedAddress?.prefecture ?? "",
        city: viewer.savedAddress?.city ?? "",
        street: viewer.savedAddress?.street ?? "",
        building: viewer.savedAddress?.building ?? "",
      };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Shipping address</h1>
      <AddressForm initialValues={initialValues} />
    </div>
  );
}
