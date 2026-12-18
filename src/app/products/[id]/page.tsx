import { connection } from "next/server";
import { Suspense } from "react";
import { productForPage, type ProductPageOutcome } from "@/catalogue";
import { yen } from "@/pages-support/showing";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { AddToCartButton } from "./add-to-cart-button";

type ProductPageRefusal = Extract<ProductPageOutcome, { ok: false }>["refusal"];

const REFUSAL_MESSAGES: Record<ProductPageRefusal, string> = {
  "product-not-found": "Product not found.",
  "product-off-sale": "This product is no longer available.",
};

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <ProductDetails params={params} />
      </Suspense>
    </main>
  );
}

async function ProductDetails({ params }: { params: PageProps<"/products/[id]">["params"] }) {
  const { id } = await params;
  await connection();
  const viewer = await whoIsAsking();
  const outcome = await productForPage(id, viewerCustomerId(viewer));
  if (!outcome.ok) {
    return <h1 className="text-2xl font-semibold">{REFUSAL_MESSAGES[outcome.refusal]}</h1>;
  }
  const { product } = outcome;
  return (
    <article>
      <h1 className="mb-4 text-2xl font-semibold">{product.name}</h1>
      {product.pictures.length === 0 ? (
        <p className="rounded-lg border border-stone-200 bg-stone-100 p-8 text-center text-stone-600">
          No picture available
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {product.pictures.map((picture, index) => (
            <img
              key={`${picture}-${String(index)}`}
              src={picture}
              alt={product.pictures.length === 1 ? product.name : `${product.name}, picture ${String(index + 1)} of ${String(product.pictures.length)}`}
              className="aspect-square w-full rounded object-cover"
            />
          ))}
        </div>
      )}
      <p className="mt-4">{product.description}</p>
      <p className="mt-4 text-xl">{yen(product.price)}</p>
      <p className="text-stone-600">{product.available === 0 ? "Out of stock" : `${String(product.available)} available`}</p>
      {(viewer === null || viewer.role === "customer") && (
        <AddToCartButton productId={product.id} disabled={product.available === 0} />
      )}
    </article>
  );
}
