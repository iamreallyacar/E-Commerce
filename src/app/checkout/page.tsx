import { Suspense } from "react";
import type { AddressField, AddressFieldValues } from "@/pages-support/address-entry";
import { AddressForm } from "./address-form";
import { requireCheckoutCustomer } from "./checkout-guard";

interface CheckoutPageProps {
  searchParams: Promise<Partial<Record<AddressField, string | string[]>>>;
}

function singleParam(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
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
  const guard = await requireCheckoutCustomer();
  if (!guard.ok) {
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }
  const { viewer } = guard;

  const params = await searchParams;
  const postcode = singleParam(params.postcode);
  const prefecture = singleParam(params.prefecture);
  const city = singleParam(params.city);
  const street = singleParam(params.street);
  const building = singleParam(params.building);
  const hasSearchAddress =
    postcode !== undefined ||
    prefecture !== undefined ||
    city !== undefined ||
    street !== undefined ||
    building !== undefined;

  const initialValues: AddressFieldValues = hasSearchAddress
    ? {
        postcode: postcode ?? "",
        prefecture: prefecture ?? "",
        city: city ?? "",
        street: street ?? "",
        building: building ?? "",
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
