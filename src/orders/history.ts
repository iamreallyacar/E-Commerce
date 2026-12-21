import { customerContact } from "@/accounts";
import { database, inTransaction } from "@/environment";
import {
  toOrderStatus,
  type CustomerVisibleOrderStatus,
  type OrderStatus,
  type ShippingAddress,
  type ShownOrderLine,
} from "./types";

const TRANSITION_TIME_LIMIT_MS = 5_000;
const CUSTOMER_VISIBLE_STATUSES: CustomerVisibleOrderStatus[] = [
  "paid",
  "refund_pending",
  "refunded",
  "shipped",
  "delivered",
];
const REVENUE_STATUSES: OrderStatus[] = ["paid", "shipped", "delivered"];

export interface CustomerOrderSummary {
  number: string;
  status: CustomerVisibleOrderStatus;
  total: number;
  startedAt: Date;
  paidAt: Date | null;
  itemCount: number;
}

export interface StaffOrderSummary {
  number: string;
  customerName: string;
  status: OrderStatus;
  total: number;
  startedAt: Date;
  paidAt: Date | null;
}

export interface StaffOrderDetail {
  number: string;
  customerName: string;
  customerEmail: string | null;
  status: OrderStatus;
  lines: ShownOrderLine[];
  total: number;
  shippingAddress: ShippingAddress;
  startedAt: Date;
  paidAt: Date | null;
  paymentIntentId: string | null;
  refundId: string | null;
  refundedAt: Date | null;
}

export type StaffOrderOutcome =
  | { ok: true; order: StaffOrderDetail }
  | { ok: false; refusal: "order-not-found" };

export type AdvanceOrderStatusOutcome =
  | { ok: true; status: "shipped" | "delivered" }
  | { ok: false; refusal: "order-not-found" | "invalid-transition" };

export interface SalesOverview {
  totalRevenue: number;
  orderCount: number;
}

export async function ordersForCustomer(customerId: string): Promise<CustomerOrderSummary[]> {
  const rows = await database().order.findMany({
    where: {
      customerId,
      status: { in: CUSTOMER_VISIBLE_STATUSES },
    },
    orderBy: [{ startedAt: "desc" }, { id: "desc" }],
    include: {
      lines: {
        select: { quantity: true },
      },
    },
  });

  return rows.map((row) => ({
    number: row.number,
    status: toOrderStatus(row.status) as CustomerVisibleOrderStatus,
    total: row.total,
    startedAt: row.startedAt,
    paidAt: row.paidAt,
    itemCount: row.lines.reduce((sum, line) => sum + line.quantity, 0),
  }));
}

export async function allOrdersForStaff(statusFilter?: OrderStatus): Promise<StaffOrderSummary[]> {
  const rows = await database().order.findMany({
    where: statusFilter !== undefined ? { status: statusFilter } : undefined,
    orderBy: [{ startedAt: "desc" }, { id: "desc" }],
    select: {
      number: true,
      customerName: true,
      status: true,
      total: true,
      startedAt: true,
      paidAt: true,
    },
  });

  return rows.map((row) => ({
    number: row.number,
    customerName: row.customerName,
    status: toOrderStatus(row.status),
    total: row.total,
    startedAt: row.startedAt,
    paidAt: row.paidAt,
  }));
}

export async function orderForStaff(orderNumber: string): Promise<StaffOrderOutcome> {
  const db = database();
  const row = await db.order.findUnique({
    where: { number: orderNumber },
    include: {
      lines: {
        orderBy: { position: "asc" },
        select: { name: true, variantLabel: true, sku: true, quantity: true, price: true },
      },
    },
  });
  if (row === null) {
    return { ok: false, refusal: "order-not-found" };
  }

  const contact = await customerContact(db, row.customerId);
  return {
    ok: true,
    order: {
      number: row.number,
      customerName: row.customerName,
      customerEmail: contact.ok ? contact.email : null,
      status: toOrderStatus(row.status),
      lines: row.lines,
      total: row.total,
      shippingAddress: {
        postcode: row.shipPostcode,
        prefecture: row.shipPrefecture,
        city: row.shipCity,
        street: row.shipStreet,
        building: row.shipBuilding,
      },
      startedAt: row.startedAt,
      paidAt: row.paidAt,
      paymentIntentId: row.paymentIntentId,
      refundId: row.refundId,
      refundedAt: row.refundedAt,
    },
  };
}

export function isAllowedStatusTransition(current: OrderStatus, next: OrderStatus): boolean {
  return (current === "paid" && next === "shipped") || (current === "shipped" && next === "delivered");
}

export async function advanceOrderStatus(
  orderNumber: string,
  nextStatus: "shipped" | "delivered",
): Promise<AdvanceOrderStatusOutcome> {
  return inTransaction(
    async (transaction) => {
      const rows = await transaction.$queryRaw<{ id: string; status: string }[]>`
        SELECT id, status
        FROM orders
        WHERE number = ${orderNumber}
        FOR UPDATE
      `;
      const row = rows[0];
      if (row === undefined) {
        return { ok: false, refusal: "order-not-found" };
      }

      const currentStatus = toOrderStatus(row.status);
      if (!isAllowedStatusTransition(currentStatus, nextStatus)) {
        return { ok: false, refusal: "invalid-transition" };
      }

      await transaction.order.update({
        where: { id: row.id },
        data: { status: nextStatus },
      });
      return { ok: true, status: nextStatus };
    },
    { timeLimitMs: TRANSITION_TIME_LIMIT_MS },
  );
}

export async function salesOverview(): Promise<SalesOverview> {
  const aggregate = await database().order.aggregate({
    where: { status: { in: REVENUE_STATUSES } },
    _sum: { total: true },
    _count: { _all: true },
  });
  return {
    totalRevenue: aggregate._sum.total ?? 0,
    orderCount: aggregate._count._all,
  };
}
