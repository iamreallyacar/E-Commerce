import { connection } from "next/server";
import { Suspense } from "react";
import { browseProducts, listCategories, parseProductListQuery, type RawSearchParams } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { CatalogueView } from "./catalogue-view";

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
  const [result, categories] = await Promise.all([
    browseProducts(query, viewerCustomerId(viewer)),
    listCategories(),
  ]);
  return (
    <CatalogueView
      basePath="/"
      query={query}
      result={result}
      categories={categories}
      showCategoryFilter={true}
    />
  );
}
