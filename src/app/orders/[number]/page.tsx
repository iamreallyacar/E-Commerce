import Link from "next/link";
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
    <main className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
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
    const returnPath =
      sessionId !== undefined && sessionId.length > 0
        ? `/orders/${number}?session_id=${encodeURIComponent(sessionId)}`
        : `/orders/${number}`;
    redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  }
  if (viewer.role !== "customer") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">This page is for customer accounts.</h1>
      </div>
    );
  }

  const outcome = await orderForCustomer(viewer.id, number, sessionId ?? null);
  if (!outcome.ok) {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">Order not found.</h1>
        <p className="mt-4">
          <Link href="/orders" className="brand-link text-sm">
            Back to orders
          </Link>
        </p>
      </div>
    );
  }

  const { order } = outcome;
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-sm text-ink-muted">
          <Link href="/orders" className="brand-link">
            Orders
          </Link>
        </p>
        <h1 className="font-mono text-2xl font-semibold sm:text-3xl">{order.number}</h1>
      </div>

      <div className="brand-alert-info flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-medium">{order.statusMessage}</p>
        {order.status === "paid" && <CancelCustomerOrderButton orderNumber={order.number} />}
      </div>

      <OrderLinesTable lines={order.lines} />

      <div className="brand-card space-y-4 p-5">
        <p className="tabular-nums text-xl font-semibold text-foreground">Total {yen(order.total)}</p>
        <div className="border-t border-border-subtle pt-4">
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Shipping address
          </h2>
          <p className="text-sm text-foreground">{shownAddress(order.shippingAddress)}</p>
        </div>
      </div>
    </div>
  );
}
