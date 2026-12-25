import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { productForPage, type ProductPageOutcome } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { VariantPurchasePanel } from "./add-to-cart-button";
import { ProductGallery } from "./product-gallery";
import { WeatherBadges } from "@/app/weather-badges";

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
          <ProductGallery
            productName={product.name}
            pictures={product.pictures}
            spinFrames={product.spinFrames}
          />
        </div>

        <div className="lg:col-span-5">
          <div className="brand-card p-5 sm:p-6">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {product.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">{product.description}</p>
            {(product.weatherTags.length > 0 || product.tempRatingC !== null) && (
              <div className="mt-4">
                <WeatherBadges
                  weatherTags={product.weatherTags}
                  tempRatingC={product.tempRatingC}
                />
              </div>
            )}
            {(product.weightGrams !== null || product.packedVolumeMl !== null || product.modelUrl !== null) && (
              <div className="mt-4 rounded-md border border-border-subtle bg-surface-subtle/60 p-3 text-xs text-ink-muted" data-testid="product-gear-specs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {product.weightGrams !== null && (
                    <span>
                      Weight:{" "}
                      <strong className="font-semibold text-foreground tabular-nums">
                        {product.weightGrams >= 1000
                          ? `${(product.weightGrams / 1000).toFixed(2)} kg`
                          : `${String(product.weightGrams)} g`}
                      </strong>
                    </span>
                  )}
                  {product.packedVolumeMl !== null && (
                    <span>
                      Packed volume:{" "}
                      <strong className="font-semibold text-foreground tabular-nums">
                        {product.packedVolumeMl >= 1000
                          ? `${(product.packedVolumeMl / 1000).toFixed(1)} L`
                          : `${String(product.packedVolumeMl)} mL`}
                      </strong>
                    </span>
                  )}
                </div>
                {product.modelUrl !== null && (
                  <p className="mt-2">
                    <Link
                      href={`/campsite?add=${encodeURIComponent(product.id)}`}
                      className="brand-link font-medium"
                    >
                      Preview in 3D campsite →
                    </Link>
                  </p>
                )}
              </div>
            )}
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
