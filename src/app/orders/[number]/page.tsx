import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { orderForCustomer } from "@/orders";
import { shownAddress, yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { OrderLinesTable } from "../order-lines-table";
import { CancelCustomerOrderButton } from "./cancel-order-button";

interface OrderPageProps {
  params: Promise<{ number: string }>;
  searchParams: Promise<{ session_id?: string | string[] }>;
}

export default function OrderPage({ params, searchParams }: OrderPageProps) {
  return (
    <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      <Suspense fallback={<p>Loading…</p>}>
        <OrderContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function OrderContent({ params, searchParams }: OrderPageProps) {
  await connection();
  const [{ number }, { session_id: rawSessionId }, viewer] = await Promise.all([params, searchParams, whoIsAsking()]);
  const sessionId = typeof rawSessionId === "string" ? rawSessionId : undefined;

  if (viewer === null) {
    const returnPath = sessionId !== undefined && sessionId.length > 0
      ? `/orders/${number}?session_id=${encodeURIComponent(sessionId)}`
      : `/orders/${number}`;
    redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  }
  if (viewer.role !== "customer") {
    return <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>;
  }

  const outcome = await orderForCustomer(viewer.id, number, sessionId ?? null);
  if (!outcome.ok) {
    return <h1 className="text-2xl font-semibold">Order not found.</h1>;
  }

  const { order } = outcome;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{order.number}</h1>
      <p className="text-lg font-medium">{order.statusMessage}</p>
      {order.status === "paid" && <CancelCustomerOrderButton orderNumber={order.number} />}
      <OrderLinesTable lines={order.lines} />
      <p className="text-xl font-semibold">Total {yen(order.total)}</p>
      <div>
        <h2 className="mb-1 text-sm font-semibold text-stone-600">Shipping address</h2>
        <p>{shownAddress(order.shippingAddress)}</p>
      </div>
    </div>
  );
}
