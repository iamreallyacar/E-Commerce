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
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffOverviewContent />
      </Suspense>
    </main>
  );
}

async function StaffOverviewContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const [sales, lowStock] = await Promise.all([salesOverview(), lowStockVariantsForStaff(5)]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Staff overview</h1>
        <StaffNav />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded border border-stone-300 p-4">
          <p className="text-sm text-stone-600">Total revenue (paid, shipped, delivered)</p>
          <p className="mt-1 text-2xl font-semibold">{yen(sales.totalRevenue)}</p>
        </div>
        <div className="rounded border border-stone-300 p-4">
          <p className="text-sm text-stone-600">Orders (paid, shipped, delivered)</p>
          <p className="mt-1 text-2xl font-semibold">{String(sales.orderCount)}</p>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Low stock (5 or fewer in stock)</h2>
        {lowStock.length === 0 ? (
          <p className="text-stone-600">No on-sale variants are low on stock.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-300">
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Variant / SKU</th>
                  <th className="py-2 pr-4">Category</th>
                  <th className="py-2 pr-4">In stock</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((item) => (
                  <tr key={item.variantId} className="border-b border-stone-200">
                    <td className="py-2 pr-4 font-medium">{item.productName}</td>
                    <td className="py-2 pr-4 text-stone-700">
                      <div>{item.variantLabel}</div>
                      <div className="text-xs text-stone-500">{item.sku}</div>
                    </td>
                    <td className="py-2 pr-4 text-stone-600">{item.categoryName}</td>
                    <td className="py-2 pr-4">{String(item.inStock)}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-3">
                        <Link href={`/staff/products/${item.productId}`} className="underline">
                          Edit
                        </Link>
                        <Link
                          href={`/staff/products/${item.productId}/variants/${item.variantId}/ledger`}
                          className="underline"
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
