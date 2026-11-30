export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

export interface ShippingAddress {
  postcode: string;
  prefecture: string;
  city: string;
  street: string;
  building: string | null;
}

export interface ShownOrder {
  number: string;
  status: OrderStatus;
  statusMessage: string;
  lines: { name: string; quantity: number; price: number }[];
  total: number;
  shippingAddress: ShippingAddress;
  startedAt: Date;
}
