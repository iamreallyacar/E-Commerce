import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listAllProductsForStaff } from "@/catalogue";
import { yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";
import { toggleProductOnSaleAction } from "./actions";

export default function StaffProductsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffProductsContent />
      </Suspense>
    </main>
  );
}

async function StaffProductsContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const products = await listAllProductsForStaff();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold">Manage products</h1>
          <Link href="/staff/products/new" className="rounded bg-stone-800 px-4 py-2 text-sm text-white">
            Add product
          </Link>
        </div>
        <StaffNav />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-stone-300">
              <th className="py-2 pr-4">Product</th>
              <th className="py-2 pr-4">Category</th>
              <th className="py-2 pr-4">Price</th>
              <th className="py-2 pr-4">Variants</th>
              <th className="py-2 pr-4">Stock</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id} className="border-b border-stone-200">
                <td className="py-2 pr-4 font-medium">{product.name}</td>
                <td className="py-2 pr-4 text-stone-600">{product.categoryName}</td>
                <td className="py-2 pr-4">
                  {product.hasMultiplePrices ? `from ${yen(product.minPrice)}` : yen(product.minPrice)}
                </td>
                <td className="py-2 pr-4">{String(product.variantCount)}</td>
                <td className="py-2 pr-4">
                  {String(product.inStock)}
                  {product.held > 0 ? ` (${String(product.held)} held)` : ""}
                </td>
                <td className="py-2 pr-4">{product.onSale ? "On sale" : "Off sale"}</td>
                <td className="py-2">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/staff/products/${product.id}`} className="underline">
                      Edit
                    </Link>
                    <form action={toggleProductOnSaleAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="onSale" value={product.onSale ? "false" : "true"} />
                      <button type="submit" className="underline">
                        {product.onSale ? "Take off sale" : "Put back on sale"}
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
