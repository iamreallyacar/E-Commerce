import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { allOrdersForStaff, type OrderStatus } from "@/orders";
import { yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../staff-nav";

const STATUS_OPTIONS: { value: OrderStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "refund_pending", label: "Refund pending" },
  { value: "refunded", label: "Refunded" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_BADGE_CLASSES: Record<OrderStatus, string> = {
  pending: "brand-badge brand-badge-neutral",
  paid: "brand-badge brand-badge-forest",
  refund_pending: "brand-badge brand-badge-amber",
  refunded: "brand-badge brand-badge-danger",
  shipped: "brand-badge brand-badge-indigo",
  delivered: "brand-badge brand-badge-neutral",
  cancelled: "brand-badge brand-badge-danger",
};

function parseStatusFilter(raw: string | string[] | undefined): OrderStatus | undefined {
  if (typeof raw !== "string") {
    return undefined;
  }
  switch (raw) {
    case "pending":
    case "paid":
    case "refund_pending":
    case "refunded":
    case "shipped":
    case "delivered":
    case "cancelled":
      return raw;
    default:
      return undefined;
  }
}

interface StaffOrdersPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

export default function StaffOrdersPage({ searchParams }: StaffOrdersPageProps) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffOrdersContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StaffOrdersContent({ searchParams }: StaffOrdersPageProps) {
  await connection();
  const [params, viewer] = await Promise.all([searchParams, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const statusFilter = parseStatusFilter(params.status);
  const orders = await allOrdersForStaff(statusFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold sm:text-3xl">Manage orders</h1>
        <StaffNav />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {STATUS_OPTIONS.map((option) => {
          const active =
            (option.value === "all" && statusFilter === undefined) || option.value === statusFilter;
          const href = option.value === "all" ? "/staff/orders" : `/staff/orders?status=${option.value}`;
          return (
            <Link
              key={option.value}
              href={href}
              className={
                active
                  ? "rounded-lg bg-forest px-3.5 py-1.5 font-medium text-surface"
                  : "rounded-lg border border-border bg-surface px-3.5 py-1.5 font-medium text-ink-muted transition-colors hover:border-forest/50 hover:text-forest"
              }
            >
              {option.label}
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <div className="brand-card p-8 text-center text-sm text-ink-muted">
          No orders match this filter.
        </div>
      ) : (
        <div className="brand-table-wrap">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {orders.map((order) => (
                <tr key={order.number}>
                  <td className="px-4 py-3 font-mono font-medium">
                    <Link href={`/staff/orders/${order.number}`} className="brand-link">
                      {order.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-foreground">{order.customerName}</td>
                  <td className="px-4 py-3 tabular-nums text-ink-muted">
                    {order.startedAt.toISOString().slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={STATUS_BADGE_CLASSES[order.status]}>
                      {STATUS_LABELS[order.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-medium text-foreground">
                    {yen(order.total)}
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
