export type OrderStatus =
  | "pending"
  | "paid"
  | "refund_pending"
  | "refunded"
  | "shipped"
  | "delivered"
  | "cancelled";

export type CustomerVisibleOrderStatus = "paid" | "refund_pending" | "refunded" | "shipped" | "delivered";

export function toOrderStatus(value: string): OrderStatus {
  switch (value) {
    case "pending":
    case "paid":
    case "refund_pending":
    case "refunded":
    case "shipped":
    case "delivered":
    case "cancelled":
      return value;
    default:
      throw new Error(`Unexpected order status in database: ${value}`);
  }
}

export interface ShippingAddress {
  postcode: string;
  prefecture: string;
  city: string;
  street: string;
  building: string | null;
}

export interface ShownOrderLine {
  name: string;
  variantLabel: string;
  sku: string;
  quantity: number;
  price: number;
}

export interface ShownOrder {
  number: string;
  status: OrderStatus;
  statusMessage: string;
  lines: ShownOrderLine[];
  total: number;
  shippingAddress: ShippingAddress;
  startedAt: Date;
}
