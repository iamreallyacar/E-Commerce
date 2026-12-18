import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { orderForStaff } from "@/orders";
import { shownAddress, yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { StaffNav } from "../../staff-nav";
import { advanceOrderStatusAction } from "./actions";

interface StaffOrderDetailPageProps {
  params: Promise<{ number: string }>;
}

export default function StaffOrderDetailPage({ params }: StaffOrderDetailPageProps) {
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <StaffOrderDetailContent params={params} />
      </Suspense>
    </main>
  );
}

async function StaffOrderDetailContent({ params }: StaffOrderDetailPageProps) {
  await connection();
  const [{ number }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>;
  }

  const outcome = await orderForStaff(number);
  if (!outcome.ok) {
    return (
      <div>
        <StaffNav />
        <h1 className="text-2xl font-semibold">Order not found.</h1>
      </div>
    );
  }

  const { order } = outcome;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Order {order.number}</h1>
        <StaffNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-stone-300 p-4">
        <div>
          <p className="text-sm text-stone-600">Status</p>
          <p className="text-lg font-semibold capitalize">{order.status}</p>
        </div>
        {order.status === "paid" && (
          <form action={advanceOrderStatusAction}>
            <input type="hidden" name="orderNumber" value={order.number} />
            <input type="hidden" name="nextStatus" value="shipped" />
            <button type="submit" className="rounded bg-stone-800 px-4 py-2 text-white">
              Mark as shipped
            </button>
          </form>
        )}
        {order.status === "shipped" && (
          <form action={advanceOrderStatusAction}>
            <input type="hidden" name="orderNumber" value={order.number} />
            <input type="hidden" name="nextStatus" value="delivered" />
            <button type="submit" className="rounded bg-stone-800 px-4 py-2 text-white">
              Mark as delivered
            </button>
          </form>
        )}
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded border border-stone-300 p-4">
          <h2 className="mb-1 text-sm font-semibold text-stone-600">Customer</h2>
          <p className="font-medium">{order.customerName}</p>
          {order.customerEmail !== null && <p className="text-sm text-stone-600">{order.customerEmail}</p>}
        </div>
        <div className="rounded border border-stone-300 p-4">
          <h2 className="mb-1 text-sm font-semibold text-stone-600">Shipping address</h2>
          <p>{shownAddress(order.shippingAddress)}</p>
        </div>
      </section>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-stone-300">
              <th className="py-2 pr-4">Product</th>
              <th className="py-2 pr-4">Quantity</th>
              <th className="py-2 pr-4">Price</th>
              <th className="py-2">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.lines.map((line, index) => (
              <tr key={index} className="border-b border-stone-200">
                <td className="py-2 pr-4">{line.name}</td>
                <td className="py-2 pr-4">{String(line.quantity)}</td>
                <td className="py-2 pr-4">{yen(line.price)}</td>
                <td className="py-2">{yen(line.price * line.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xl font-semibold">Total {yen(order.total)}</p>

      <div>
        <Link href="/staff/orders" className="underline">
          Back to orders
        </Link>
      </div>
    </div>
  );
}
