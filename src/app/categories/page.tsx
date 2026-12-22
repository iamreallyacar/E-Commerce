import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listCategories } from "@/catalogue";

export default function CategoriesPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="mb-6 text-2xl font-semibold sm:text-3xl">Categories</h1>
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <CategoryList />
      </Suspense>
    </main>
  );
}

async function CategoryList() {
  await connection();
  const categories = await listCategories();
  if (categories.length === 0) {
    return (
      <div className="brand-card p-8 text-center text-ink-muted">
        No categories available.
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/categories/${category.id}`}
            className="brand-card group flex items-center justify-between gap-3 p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-forest/50 hover:shadow-md"
          >
            <div>
              <span className="block text-lg font-semibold text-foreground group-hover:text-forest">
                {category.name}
              </span>
              <span className="mt-1 block text-sm text-ink-muted tabular-nums">
                {category.onSaleCount} {category.onSaleCount === 1 ? "product" : "products"}
              </span>
            </div>
            <span aria-hidden="true" className="text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-forest">
              →
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
