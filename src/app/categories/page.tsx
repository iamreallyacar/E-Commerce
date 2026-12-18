import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listCategories } from "@/catalogue";

export default function CategoriesPage() {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <h1 className="mb-6 text-2xl font-semibold">Categories</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <CategoryList />
      </Suspense>
    </main>
  );
}

async function CategoryList() {
  await connection();
  const categories = await listCategories();
  if (categories.length === 0) {
    return <p className="text-stone-600">No categories available.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            href={`/categories/${category.id}`}
            className="block rounded-lg border border-stone-300 p-4 hover:border-stone-500"
          >
            <span className="block text-lg font-medium">{category.name}</span>
            <span className="mt-1 block text-sm text-stone-600">
              {category.onSaleCount} {category.onSaleCount === 1 ? "product" : "products"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
