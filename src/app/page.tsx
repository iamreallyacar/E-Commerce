import { connection } from "next/server";
import { Suspense } from "react";
import { browseProducts, listCategories, parseProductListQuery, type RawSearchParams } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { CatalogueView } from "./catalogue-view";

export default function ProductListPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <h1 className="mb-6 text-2xl font-semibold">Hoshizora Camp Supply</h1>
      <Suspense fallback={<p>Loading…</p>}>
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
