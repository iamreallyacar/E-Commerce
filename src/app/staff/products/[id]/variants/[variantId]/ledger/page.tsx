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
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <VariantLedgerContent params={params} />
      </Suspense>
    </main>
  );
}

async function VariantLedgerContent({ params }: VariantLedgerPageProps) {
  await connection();
  const [{ id, variantId }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const ledger = await variantLedgerForStaff(variantId);
  if (ledger === null || ledger.productId !== id) {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">Variant not found.</h1>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Inventory ledger</h1>
        <StaffNav />
      </div>

      <div className="brand-card space-y-1 p-5">
        <p className="font-semibold text-foreground">{ledger.productName}</p>
        <p className="text-sm text-ink-muted">
          Variant: {ledger.label} · SKU: <span className="font-mono">{ledger.sku}</span>
        </p>
        <p className="tabular-nums text-sm text-ink-muted">
          Current stock: {String(ledger.inStock)}
          {ledger.held > 0 ? ` (${String(ledger.held)} held)` : ""}
        </p>
        <p className="pt-2 text-sm">
          <Link href={`/staff/products/${ledger.productId}`} className="brand-link">
            Back to product
          </Link>
        </p>
      </div>

      {ledger.entries.length === 0 ? (
        <div className="brand-card p-6 text-sm text-ink-muted">No inventory ledger entries yet.</div>
      ) : (
        <div className="brand-table-wrap">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Kind</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Balance after</th>
                <th className="px-4 py-3">Order / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {ledger.entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                    {entry.createdAt.toISOString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{entry.kind}</td>
                  <td className="px-4 py-3 tabular-nums font-semibold">
                    <span className={entry.change >= 0 ? "text-forest" : "text-danger"}>
                      {entry.change > 0 ? `+${String(entry.change)}` : String(entry.change)}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-foreground">
                    {String(entry.balanceAfter)}
                  </td>
                  <td className="px-4 py-3 text-ink-muted">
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
