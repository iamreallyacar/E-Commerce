import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listOutboxEmailsForOrder, type OutboxEmailKind, type OutboxEmailStatus } from "@/email";
import { orderForStaff, type OrderStatus } from "@/orders";
import { shownAddress, yen } from "@/pages-support/showing";
import { whoIsAsking } from "@/pages-support/who-is-asking";
import { OrderLinesTable } from "../../../orders/order-lines-table";
import { retryOutboxEmailAction } from "../../emails/actions";
import { StaffNav } from "../../staff-nav";
import { advanceOrderStatusAction } from "./actions";
import { CancelStaffOrderButton } from "./cancel-order-button";

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  refund_pending: "Refund pending",
  refunded: "Refunded",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const EMAIL_KIND_LABELS: Record<OutboxEmailKind, string> = {
  order_confirmation: "Order confirmation",
  order_refund: "Order refund",
  password_reset: "Password reset",
};

const EMAIL_STATUS_LABELS: Record<OutboxEmailStatus, string> = {
  pending: "Pending",
  sent: "Sent",
  failed: "Failed",
};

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
  const orderEmails = await listOutboxEmailsForOrder(order.number);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="mb-4 text-2xl font-semibold">Order {order.number}</h1>
        <StaffNav />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-stone-300 p-4">
        <div>
          <p className="text-sm text-stone-600">Status</p>
          <p className="text-lg font-semibold">{STATUS_LABELS[order.status]}</p>
          {order.paymentIntentId !== null && (
            <p className="text-xs text-stone-500">Payment intent: {order.paymentIntentId}</p>
          )}
          {order.refundId !== null && (
            <p className="text-xs text-stone-500">Refund: {order.refundId}</p>
          )}
        </div>
        {order.status === "paid" && (
          <div className="flex flex-wrap items-start gap-3">
            <form action={advanceOrderStatusAction}>
              <input type="hidden" name="orderNumber" value={order.number} />
              <input type="hidden" name="nextStatus" value="shipped" />
              <button type="submit" className="rounded bg-stone-800 px-4 py-2 text-white">
                Mark as shipped
              </button>
            </form>
            <CancelStaffOrderButton orderNumber={order.number} />
          </div>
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

      <OrderLinesTable lines={order.lines} />

      <p className="text-xl font-semibold">Total {yen(order.total)}</p>

      <section className="flex flex-col gap-3 rounded border border-stone-300 p-4">
        <h2 className="text-base font-semibold">Order emails</h2>
        {orderEmails.length === 0 ? (
          <p className="text-sm text-stone-600">No emails queued for this order yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {orderEmails.map((email) => (
              <li
                key={email.id}
                className="flex flex-col gap-1 border-t border-stone-200 pt-3 first:border-t-0 first:pt-0 text-sm break-words"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-stone-200 px-2 py-0.5 text-xs font-semibold">
                      {EMAIL_STATUS_LABELS[email.status]}
                    </span>
                    <span className="font-medium">{EMAIL_KIND_LABELS[email.kind]}</span>
                  </div>
                  <span className="text-xs text-stone-500">
                    Attempts: {email.attempts}/{email.maxAttempts}
                  </span>
                </div>
                <p className="text-xs text-stone-600">
                  To: {email.recipientEmail} · Created: {email.createdAt.toISOString()}
                  {email.sentAt !== null ? ` · Sent: ${email.sentAt.toISOString()}` : ""}
                </p>
                {email.lastError !== null && (
                  <p className="text-xs text-red-700">Last error: {email.lastError}</p>
                )}
                {email.status === "failed" && (
                  <form action={retryOutboxEmailAction} className="pt-1">
                    <input type="hidden" name="emailId" value={email.id} />
                    <input type="hidden" name="orderNumber" value={order.number} />
                    <button
                      type="submit"
                      className="rounded border border-stone-500 px-3 py-1 text-xs font-medium hover:bg-stone-100"
                    >
                      Retry delivery
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div>
        <Link href="/staff/orders" className="underline">
          Back to orders
        </Link>
      </div>
    </div>
  );
}
