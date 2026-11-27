import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listProducts } from "@/catalogue";
import { yen } from "@/pages-support/showing";

export default function ProductListPage() {
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-8">
      <h1 className="mb-6 text-2xl font-semibold">Hoshizora Camp Supply</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <ProductList />
      </Suspense>
    </main>
  );
}

async function ProductList() {
  // Read at each request, never at build, when the tables may not be migrated yet (MODULES/pages.md).
  await connection();
  // Every viewer is a visitor until login comes in slice 3.
  const products = await listProducts(null);
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {products.map((product) => (
        <li key={product.id}>
          <Link href={`/products/${product.id}`} className="block rounded-lg border border-stone-300 p-3 hover:border-stone-500">
            {product.firstPicture !== null && (
              // Empty alt text, since the name in the same link already says what it shows.
              <img src={product.firstPicture} alt="" className="aspect-square w-full rounded object-cover" />
            )}
            <span className="mt-2 block font-medium">{product.name}</span>
            <span className="block">{yen(product.price)}</span>
            <span className="block text-sm text-stone-600">
              {product.available === 0 ? "Out of stock" : `${String(product.available)} available`}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
