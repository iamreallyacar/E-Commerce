import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { productForPage, type ProductPageOutcome } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { VariantPurchasePanel } from "./add-to-cart-button";

type ProductPageRefusal = Extract<ProductPageOutcome, { ok: false }>["refusal"];

const REFUSAL_MESSAGES: Record<ProductPageRefusal, string> = {
  "product-not-found": "Product not found.",
  "product-off-sale": "This product is no longer available.",
};

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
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
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">{REFUSAL_MESSAGES[outcome.refusal]}</h1>
        <p className="mt-4">
          <Link href="/" className="brand-link text-sm">
            Back to catalogue
          </Link>
        </p>
      </div>
    );
  }
  const { product } = outcome;
  return (
    <article className="space-y-6">
      <p className="text-sm text-ink-muted">
        <Link href="/" className="brand-link">
          Catalogue
        </Link>
      </p>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {product.pictures.length === 0 ? (
            <div className="brand-card flex aspect-square items-center justify-center bg-surface-subtle p-8 text-center text-ink-subtle">
              No picture available
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {product.pictures.map((picture, index) => (
                <div
                  key={`${picture}-${String(index)}`}
                  className={`overflow-hidden rounded-xl border border-border bg-surface-subtle ${
                    product.pictures.length === 1 || index === 0 ? "sm:col-span-2" : ""
                  }`}
                >
                  <img
                    src={picture}
                    alt={
                      product.pictures.length === 1
                        ? product.name
                        : `${product.name}, picture ${String(index + 1)} of ${String(product.pictures.length)}`
                    }
                    className="aspect-square w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="brand-card p-5 sm:p-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{product.description}</p>
            <div className="mt-5 border-t border-border-subtle pt-5">
              <VariantPurchasePanel
                variants={product.variants}
                canShop={viewer === null || viewer.role === "customer"}
              />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
