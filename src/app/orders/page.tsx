import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ordersForCustomer, type CustomerVisibleOrderStatus } from "@/orders";
import { yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";

const STATUS_LABELS: Record<CustomerVisibleOrderStatus, string> = {
  paid: "Paid",
  refund_pending: "Refund in progress",
  refunded: "Refunded",
  shipped: "Shipped",
  delivered: "Delivered",
};

const STATUS_BADGE_CLASSES: Record<CustomerVisibleOrderStatus, string> = {
  paid: "brand-badge brand-badge-forest",
  refund_pending: "brand-badge brand-badge-amber",
  refunded: "brand-badge brand-badge-danger",
  shipped: "brand-badge brand-badge-indigo",
  delivered: "brand-badge brand-badge-neutral",
};

export default function OrdersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <OrdersContent />
      </Suspense>
    </main>
  );
}

async function OrdersContent() {
  await connection();
  const viewer = await whoIsAsking();
  if (viewer === null) {
    redirect("/login?next=%2Forders");
  }
  if (viewer.role !== "customer") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>
      </div>
    );
  }

  const orders = await ordersForCustomer(viewer.id);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold sm:text-3xl">Orders</h1>
      {orders.length === 0 ? (
        <div className="brand-card p-8 text-center">
          <p className="text-ink-muted">You have no orders yet.</p>
          <p className="mt-4">
            <Link href="/" className="brand-btn-primary">
              Browse catalogue
            </Link>
          </p>
        </div>
      ) : (
        <ul className="brand-card divide-y divide-border-subtle">
          {orders.map((order) => (
            <li key={order.number} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
              <div className="flex flex-col gap-1">
                <Link href={`/orders/${order.number}`} className="brand-link font-mono text-sm font-semibold">
                  {order.number}
                </Link>
                <p className="tabular-nums text-xs text-ink-muted">
                  {order.startedAt.toISOString().slice(0, 10)} · {String(order.itemCount)}{" "}
                  {order.itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={STATUS_BADGE_CLASSES[order.status]}>
                  {STATUS_LABELS[order.status]}
                </span>
                <span className="tabular-nums font-semibold text-foreground">{yen(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
