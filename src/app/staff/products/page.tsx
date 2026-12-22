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
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffProductsContent />
      </Suspense>
    </main>
  );
}

async function StaffProductsContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const products = await listAllProductsForStaff();

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold sm:text-3xl">Manage products</h1>
          <Link href="/staff/products/new" className="brand-btn-primary text-sm">
            Add product
          </Link>
        </div>
        <StaffNav />
      </div>

      <div className="brand-table-wrap">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Variants</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {products.map((product) => (
              <tr key={product.id}>
                <td className="px-4 py-3 font-medium text-foreground">{product.name}</td>
                <td className="px-4 py-3 text-ink-muted">{product.categoryName}</td>
                <td className="px-4 py-3 tabular-nums text-foreground">
                  {product.hasMultiplePrices ? `from ${yen(product.minPrice)}` : yen(product.minPrice)}
                </td>
                <td className="px-4 py-3 tabular-nums text-ink-muted">{String(product.variantCount)}</td>
                <td className="px-4 py-3 tabular-nums text-ink-muted">
                  {String(product.inStock)}
                  {product.held > 0 ? ` (${String(product.held)} held)` : ""}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`brand-badge ${
                      product.onSale ? "brand-badge-forest" : "brand-badge-neutral"
                    }`}
                  >
                    {product.onSale ? "On sale" : "Off sale"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/staff/products/${product.id}`} className="brand-link">
                      Edit
                    </Link>
                    <form action={toggleProductOnSaleAction}>
                      <input type="hidden" name="productId" value={product.id} />
                      <input type="hidden" name="onSale" value={product.onSale ? "false" : "true"} />
                      <button type="submit" className="brand-link cursor-pointer">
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
