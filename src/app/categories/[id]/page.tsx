import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { browseProducts, categoryById, parseProductListQuery, type RawSearchParams } from "@/catalogue";
import { viewerCustomerId, whoIsAsking } from "@/pages-support/who-is-asking";
import { CatalogueView } from "../../catalogue-view";

export default function CategoryProductsPage({
  params,
  searchParams,
}: PageProps<"/categories/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <CategoryProducts params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CategoryProducts({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { id } = await params;
  await connection();
  const category = await categoryById(id);
  if (category === null) {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">Category not found.</h1>
        <p className="mt-4">
          <Link href="/categories" className="brand-link">
            Back to categories
          </Link>
        </p>
      </div>
    );
  }
  const rawParams = await searchParams;
  const query = { ...parseProductListQuery(rawParams), categoryId: category.id };
  const viewer = await whoIsAsking();
  const result = await browseProducts(query, viewerCustomerId(viewer));

  return (
    <div>
      <p className="mb-2 text-sm text-ink-muted">
        <Link href="/categories" className="brand-link">
          Categories
        </Link>
        <span className="mx-2">/</span>
        <span>{category.name}</span>
      </p>
      <h1 className="mb-6 text-2xl font-semibold sm:text-3xl">{category.name}</h1>
      <CatalogueView
        basePath={`/categories/${category.id}`}
        query={query}
        result={result}
        showCategoryFilter={false}
      />
    </div>
  );
}
