import { connection } from "next/server";
import { Suspense } from "react";
import {
  browseProducts,
  listCategories,
  listProducts,
  parseProductListQuery,
  type RawSearchParams,
} from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { getLakeKawaguchiForecast } from "@/weather";
import { CatalogueView } from "./catalogue-view";
import { WeatherGearPicks } from "./weather-gear-picks";

export default function ProductListPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Hoshizora Camp Supply
        </h1>
        <p className="text-sm text-ink-muted">Fuji Five Lakes · Field-tested camping gear</p>
      </div>
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductList({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  await connection();
  const rawParams = await searchParams;
  const query = parseProductListQuery(rawParams);
  const viewer = await whoIsAsking();
  const customerId = viewerCustomerId(viewer);
  const [result, categories, allProducts, forecast] = await Promise.all([
    browseProducts(query, customerId),
    listCategories(),
    listProducts(customerId),
    getLakeKawaguchiForecast(),
  ]);
  const candidates = allProducts.map((product) => ({
    id: product.id,
    name: product.name,
    minPrice: product.minPrice,
    hasMultiplePrices: product.hasMultiplePrices,
    firstPicture: product.firstPicture,
    weatherTags: product.weatherTags,
    tempRatingC: product.tempRatingC,
    available: product.available,
  }));
  return (
    <>
      <WeatherGearPicks forecast={forecast} candidates={candidates} />
      <CatalogueView
        basePath="/"
        query={query}
        result={result}
        categories={categories}
        showCategoryFilter={true}
      />
    </>
  );
}
