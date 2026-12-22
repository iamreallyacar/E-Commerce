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

const EMAIL_STATUS_BADGE: Record<OutboxEmailStatus, string> = {
  pending: "brand-badge brand-badge-amber",
  sent: "brand-badge brand-badge-forest",
  failed: "brand-badge brand-badge-danger",
};

interface StaffOrderDetailPageProps {
  params: Promise<{ number: string }>;
}

export default function StaffOrderDetailPage({ params }: StaffOrderDetailPageProps) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-8">
      <Suspense fallback={<p className="text-sm text-ink-muted">Loading…</p>}>
        <StaffOrderDetailContent params={params} />
      </Suspense>
    </main>
  );
}

async function StaffOrderDetailContent({ params }: StaffOrderDetailPageProps) {
  await connection();
  const [{ number }, viewer] = await Promise.all([params, whoIsAsking()]);
  if (viewer === null || viewer.role !== "staff") {
    return (
      <div className="brand-card p-8">
        <h1 className="text-2xl font-semibold">You don&apos;t have access to this page.</h1>
      </div>
    );
  }

  const outcome = await orderForStaff(number);
  if (!outcome.ok) {
    return (
      <div>
        <StaffNav />
        <div className="brand-card p-8">
          <h1 className="text-2xl font-semibold">Order not found.</h1>
        </div>
      </div>
    );
  }

  const { order } = outcome;
  const orderEmails = await listOutboxEmailsForOrder(order.number);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 font-mono text-2xl font-semibold sm:text-3xl">Order {order.number}</h1>
        <StaffNav />
      </div>

      <div className="brand-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Status</p>
          <p className="text-lg font-semibold text-foreground">{STATUS_LABELS[order.status]}</p>
          {order.paymentIntentId !== null && (
            <p className="font-mono text-xs text-ink-subtle">Payment intent: {order.paymentIntentId}</p>
          )}
          {order.refundId !== null && (
            <p className="font-mono text-xs text-ink-subtle">Refund: {order.refundId}</p>
          )}
        </div>
        {order.status === "paid" && (
          <div className="flex flex-wrap items-start gap-3">
            <form action={advanceOrderStatusAction}>
              <input type="hidden" name="orderNumber" value={order.number} />
              <input type="hidden" name="nextStatus" value="shipped" />
              <button type="submit" className="brand-btn-primary">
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
            <button type="submit" className="brand-btn-primary">
              Mark as delivered
            </button>
          </form>
        )}
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="brand-card p-5">
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">Customer</h2>
          <p className="font-semibold text-foreground">{order.customerName}</p>
          {order.customerEmail !== null && (
            <p className="text-sm text-ink-muted">{order.customerEmail}</p>
          )}
        </div>
        <div className="brand-card p-5">
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Shipping address
          </h2>
          <p className="text-sm text-foreground">{shownAddress(order.shippingAddress)}</p>
        </div>
      </section>

      <OrderLinesTable lines={order.lines} />

      <p className="tabular-nums text-xl font-semibold text-foreground">Total {yen(order.total)}</p>

      <section className="brand-card space-y-3 p-5">
        <h2 className="text-base font-semibold text-foreground">Order emails</h2>
        {orderEmails.length === 0 ? (
          <p className="text-sm text-ink-muted">No emails queued for this order yet.</p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {orderEmails.map((email) => (
              <li key={email.id} className="flex flex-col gap-1.5 py-3 text-sm break-words first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={EMAIL_STATUS_BADGE[email.status]}>
                      {EMAIL_STATUS_LABELS[email.status]}
                    </span>
                    <span className="font-medium text-foreground">{EMAIL_KIND_LABELS[email.kind]}</span>
                  </div>
                  <span className="tabular-nums text-xs text-ink-subtle">
                    Attempts: {email.attempts}/{email.maxAttempts}
                  </span>
                </div>
                <p className="text-xs text-ink-muted">
                  To: {email.recipientEmail} · Created: {email.createdAt.toISOString()}
                  {email.sentAt !== null ? ` · Sent: ${email.sentAt.toISOString()}` : ""}
                </p>
                {email.lastError !== null && (
                  <p className="text-xs font-medium text-danger">Last error: {email.lastError}</p>
                )}
                {email.status === "failed" && (
                  <form action={retryOutboxEmailAction} className="pt-1">
                    <input type="hidden" name="emailId" value={email.id} />
                    <input type="hidden" name="orderNumber" value={order.number} />
                    <button type="submit" className="brand-btn-secondary py-1 text-xs">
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
        <Link href="/staff/orders" className="brand-link text-sm font-medium">
          Back to orders
        </Link>
      </div>
    </div>
  );
}
