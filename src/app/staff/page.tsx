import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { lowStockVariantsForStaff } from "@/catalogue";
import { salesOverview } from "@/orders";
import { yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "./staff-nav";

export default function StaffOverviewPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffOverviewContent />
      </Suspense>
    </main>
  );
}

async function StaffOverviewContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const [sales, lowStock] = await Promise.all([salesOverview(), lowStockVariantsForStaff(5)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Staff overview</h1>
        <StaffNav />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="brand-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Total revenue (paid, shipped, delivered)
          </p>
          <p className="mt-2 tabular-nums text-3xl font-semibold text-forest">
            {yen(sales.totalRevenue)}
          </p>
        </div>
        <div className="brand-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Orders (paid, shipped, delivered)
          </p>
          <p className="mt-2 tabular-nums text-3xl font-semibold text-foreground">
            {String(sales.orderCount)}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Low stock (5 or fewer in stock)</h2>
        {lowStock.length === 0 ? (
          <div className="brand-card p-6 text-sm text-ink-muted">
            No on-sale variants are low on stock.
          </div>
        ) : (
          <div className="brand-table-wrap">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Variant / SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">In stock</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {lowStock.map((item) => (
                  <tr key={item.variantId}>
                    <td className="px-4 py-3 font-medium text-foreground">{item.productName}</td>
                    <td className="px-4 py-3 text-foreground">
                      <div>{item.variantLabel}</div>
                      <div className="font-mono text-xs text-ink-subtle">{item.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{item.categoryName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`brand-badge tabular-nums ${
                          item.inStock === 0 ? "brand-badge-danger" : "brand-badge-amber"
                        }`}
                      >
                        {String(item.inStock)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-3">
                        <Link href={`/staff/products/${item.productId}`} className="brand-link">
                          Edit
                        </Link>
                        <Link
                          href={`/staff/products/${item.productId}/variants/${item.variantId}/ledger`}
                          className="brand-link"
                        >
                          Ledger
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
