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
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffOrdersContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StaffOrdersContent({ searchParams }: StaffOrdersPageProps) {
  await connection();
  const [params, viewer] = await Promise.all([searchParams, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const statusFilter = parseStatusFilter(params.status);
  const orders = await allOrdersForStaff(statusFilter);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Manage orders</h1>
        <StaffNav />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {STATUS_OPTIONS.map((option) => {
          const active = (option.value === "all" && statusFilter === undefined) || option.value === statusFilter;
          const href = option.value === "all" ? "/staff/orders" : `/staff/orders?status=${option.value}`;
          return (
            <Link
              key={option.value}
              href={href}
              className={
                active
                  ? "rounded bg-stone-800 px-3 py-1 text-white"
                  : "rounded border border-stone-300 px-3 py-1 underline"
              }
            >
              {option.label}
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <p className="text-stone-600">No orders match this filter.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-300">
                <th className="py-2 pr-4">Order</th>
                <th className="py-2 pr-4">Customer</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.number} className="border-b border-stone-200">
                  <td className="py-2 pr-4 font-medium">
                    <Link href={`/staff/orders/${order.number}`} className="underline">
                      {order.number}
                    </Link>
                  </td>
                  <td className="py-2 pr-4">{order.customerName}</td>
                  <td className="py-2 pr-4 text-stone-600">{order.startedAt.toISOString().slice(0, 10)}</td>
                  <td className="py-2 pr-4">{STATUS_LABELS[order.status]}</td>
                  <td className="py-2">{yen(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
