import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { variantLedgerForStaff } from "@/catalogue";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../../../../../staff-nav";

interface VariantLedgerPageProps {
  params: Promise<{ id: string; variantId: string }>;
}

export default function VariantLedgerPage({ params }: VariantLedgerPageProps) {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <VariantLedgerContent params={params} />
      </Suspense>
    </main>
  );
}

async function VariantLedgerContent({ params }: VariantLedgerPageProps) {
  await connection();
  const [{ id, variantId }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const ledger = await variantLedgerForStaff(variantId);
  if (ledger === null || ledger.productId !== id) {
    return <h1 className="text-2xl font-semibold">Variant not found.</h1>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-2 text-2xl font-semibold">Inventory ledger</h1>
        <StaffNav />
      </div>

      <div className="rounded border border-stone-300 p-4">
        <p className="font-semibold">{ledger.productName}</p>
        <p className="text-sm text-stone-700">
          Variant: {ledger.label} · SKU: {ledger.sku}
        </p>
        <p className="text-sm text-stone-600">
          Current stock: {String(ledger.inStock)}
          {ledger.held > 0 ? ` (${String(ledger.held)} held)` : ""}
        </p>
        <p className="mt-2 text-sm">
          <Link href={`/staff/products/${ledger.productId}`} className="underline">
            Back to product
          </Link>
        </p>
      </div>

      {ledger.entries.length === 0 ? (
        <p className="text-stone-600">No inventory ledger entries yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-stone-300">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Kind</th>
                <th className="py-2 pr-4">Change</th>
                <th className="py-2 pr-4">Balance after</th>
                <th className="py-2">Order / Reason</th>
              </tr>
            </thead>
            <tbody>
              {ledger.entries.map((entry) => (
                <tr key={entry.id} className="border-b border-stone-200">
                  <td className="py-2 pr-4 text-stone-600">{entry.createdAt.toISOString()}</td>
                  <td className="py-2 pr-4 font-mono">{entry.kind}</td>
                  <td className="py-2 pr-4 font-medium">
                    {entry.change > 0 ? `+${String(entry.change)}` : String(entry.change)}
                  </td>
                  <td className="py-2 pr-4">{String(entry.balanceAfter)}</td>
                  <td className="py-2 text-stone-700">
                    {entry.orderId ? `Order ${entry.orderId}` : entry.reason ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
