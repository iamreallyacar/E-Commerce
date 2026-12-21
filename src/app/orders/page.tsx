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

export default function OrdersPage() {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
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
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }

  const orders = await ordersForCustomer(viewer.id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Orders</h1>
      {orders.length === 0 ? (
        <p className="text-stone-600">You have no orders yet.</p>
      ) : (
        <ul className="divide-y divide-stone-300 border-y border-stone-300">
          {orders.map((order) => (
            <li key={order.number} className="flex flex-wrap items-center justify-between gap-2 py-4">
              <div className="flex flex-col gap-1">
                <Link href={`/orders/${order.number}`} className="font-semibold underline">
                  {order.number}
                </Link>
                <p className="text-sm text-stone-600">
                  {order.startedAt.toISOString().slice(0, 10)} · {String(order.itemCount)}{" "}
                  {order.itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="rounded bg-stone-200 px-2 py-1 text-sm font-medium">
                  {STATUS_LABELS[order.status]}
                </span>
                <span className="font-semibold">{yen(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
