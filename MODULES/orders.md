# Orders

Module design for the Orders component in [ARCHITECTURE.md](../ARCHITECTURE.md#orders): orders from starting to pay until they end. Written in milestone 1 for starting to pay with no earlier pending order, the payment notice and the confirmation; paying again comes in milestone 5, ending due holds and the history in milestone 6, staff lists and the summary in milestone 7, and the reset's locks and page ending in milestone 8.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| paying | src/orders/paying.ts | Starting to pay |
| order numbers | src/orders/order-numbers.ts | Making order numbers |
| notices | src/orders/notices.ts | Acting on a payment notice |
| confirmation | src/orders/confirmation.ts | An order for its customer, with its status message |
| status messages | src/orders/status-messages.ts | Choosing the status message |
| starting orders | src/orders/starting-orders.ts | Replacing every order with Demo's |
| schema | prisma/schema/orders.prisma | Orders' tables: orders and order_line |

The public functions are exported from src/orders/index.ts. generateOrderNumber (in order-numbers.ts) and statusMessage (in status-messages.ts) are internal helpers exported from their modules for their unit tests, not from index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
import type { CheckedCart } from "@/cart";
import type { DatabaseClient } from "@/environment";

type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";

interface ShippingAddress { postcode: string; prefecture: string; city: string; street: string; building: string | null }
// successAddress contains {ORDER_NUMBER}, which Orders fills in, and {CHECKOUT_SESSION_ID}, which Stripe fills in.
interface StartPayingRequest { customerId: string; shippingAddress: ShippingAddress; successAddress: string; leaveAddress: string }
type StartPayingOutcome =
  | { ok: true; paymentPageAddress: string; orderNumber: string }
  | { ok: false; refusal: "cart-cannot-be-bought"; cart: CheckedCart }
  | { ok: false; refusal: "payment-not-possible" };
function startPaying(request: StartPayingRequest): Promise<StartPayingOutcome>; // CON-6

type NoticeOutcome = { ok: true } | { ok: false; refusal: "not-stripe" };
function acceptPaymentNotice(body: string, signature: string): Promise<NoticeOutcome>; // CON-6

interface ShownOrder {
  number: string; status: OrderStatus; statusMessage: string;
  lines: { name: string; quantity: number; price: number }[]; total: number; // whole yen
  shippingAddress: ShippingAddress; startedAt: Date;
}
type OrderOutcome = { ok: true; order: ShownOrder } | { ok: false; refusal: "order-not-found" };
function orderForCustomer(customerId: string, orderNumber: string, returnedSessionId: string | null): Promise<OrderOutcome>; // CON-6

function generateOrderNumber(): string; // pure; in order-numbers.ts, exported for its unit test
function statusMessage(status: OrderStatus, returnedSessionIdMatches: boolean, pageState: "open" | "complete" | "expired" | "stripe-unavailable" | null): string; // pure; in status-messages.ts, exported for its unit test

type StartingOrder = never;
function replaceWithStartingOrders(transaction: DatabaseClient, orders: StartingOrder[]): Promise<void>; // CON-21
```

StartingOrder is a placeholder until a later milestone has starting orders; until then replaceWithStartingOrders takes an empty list and only deletes.

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| orders (Order in Prisma, since order is a reserved word) | id text primary key; number text unique; customer_id text; customer_name text; ship_postcode, ship_prefecture, ship_city, ship_street text; ship_building text null; total integer; status text; payment_page_reference text, null until the page is open; started_at timestamptz; paid_at timestamptz null | The name and address are kept as they were at paying. The time of the last try to end a due order comes in milestone 6 |
| order_line (OrderLine in Prisma) | order_id text references orders, deleted with it; position integer; product_id text; name text; quantity integer; price integer; primary key order_id and position | Names and prices as they were at paying |

The Prisma models are Order (@@map("orders")) and OrderLine (@@map("order_line"), onDelete: Cascade), mapped to these table and column names with @@map and @map. customer_id and product_id are other components' ids, kept without foreign-key references so Demo's reset order needs no cross-component foreign keys. The migration, wrapped in BEGIN; and COMMIT;, adds the CHECK constraints Prisma can't express: orders.status IN ('pending', 'paid', 'shipped', 'delivered', 'cancelled'), orders.total >= 50, order_line.position >= 0, order_line.quantity >= 1, and order_line.price >= 50.

## BEHAVIOR

- Order numbers are "HCS-" and 6 characters chosen with node:crypto's randomInt(0, 32) from the 32 characters "23456789ABCDEFGHJKLMNPQRSTUVWXYZ" (2 to 9 and A to Z without I and O, SYS-43). The order is inserted with ON CONFLICT (number) DO NOTHING RETURNING id via $queryRaw, so a clash with an existing number doesn't abort the transaction; it is tried again with a new number, up to 5 times, then fails.
- startPaying runs in one transaction from Environment with a time limit of 20 seconds, longer than the one 10-second Stripe call inside it:
  1. Take the paying lock in shared mode with SELECT pg_advisory_xact_lock_shared(PAYING_LOCK_KEY) on a fixed bigint key PAYING_LOCK_KEY (46_025n), distinct from Demo's RESET_LOCK_KEY, then read the cart with Cart's cartForPaying(transaction, request.customerId) (CON-10), which locks its products.
  2. If !cart.canCheckOut, roll back via a private internal rollback sentinel caught outside inTransaction and return { ok: false, refusal: "cart-cannot-be-bought", cart }.
  3. Get the customer's name from Accounts' customerContact(transaction, request.customerId) (CON-13); if !contact.ok, throw an error.
  4. Capture startedAt = now(). Create the pending order with id = randomUUID(), a new order number, the shipping address, total = cart.subtotal, and order_line rows with 0-based position in cart order, and hold its units with Stock's holdUnits(transaction, orderId, request.customerId, ...) (CON-11); if !hold.ok, throw an error.
  5. Ask Payments' openPaymentPage (CON-12) to open a page ending at new Date(startedAt.getTime() + 30 * 60 * 1000), with {ORDER_NUMBER} in successAddress replaced by the order number, and leaveAddress. On "stripe-unavailable", log detail with console.error, roll back via the internal sentinel, and return { ok: false, refusal: "payment-not-possible" }. Otherwise update orders.payment_page_reference, let the transaction commit, and return { ok: true, paymentPageAddress: page.address, orderNumber }. Locking the customer's pending orders and ending an earlier one's page come with paying again in milestone 5.
- acceptPaymentNotice asks Payments' verifyNotice(body, signature) (CON-12) to verify the notice and returns { ok: false, refusal: "not-stripe" } when it can't, or { ok: true } for "other". For "order-paid", in one transaction with a 5-second time limit, it locks the order row with SELECT id, customer_id, status FROM orders WHERE number = ... FOR UPDATE; if the order is missing or status !== "pending", it returns { ok: true }. Otherwise it updates status = 'paid' and paid_at = now(), calls Stock's sellHeldUnits(transaction, row.id) (CON-11) and Cart's emptyCart(transaction, row.customer_id) (CON-10), and returns { ok: true } (SYS-28).
- orderForCustomer reads the order and its lines (ordered by position ASC) via database(). It returns { ok: false, refusal: "order-not-found" }, without calling Stripe, when no order has that number or it belongs to another customer (SYS-33). For a pending order where returnedSessionId !== null && order.paymentPageReference !== null && returnedSessionId === order.paymentPageReference, it reads the page's state with Payments' readPaymentPageState(order.paymentPageReference) (CON-12), logging detail and treating a refusal as "stripe-unavailable". It returns { ok: true, order } with statusMessage(...).
- Status messages: paid shows "Paid"; cancelled shows "This order was cancelled because it wasn't paid in time."; pending shows "Your payment is being confirmed." when the returned session id matches and the page reads complete, or matches and Stripe can't be reached (SYS-45), and "This order hasn't been paid yet." otherwise. Shipped and delivered show "Shipped" and "Delivered".
- replaceWithStartingOrders deletes every row from orders (cascade deletes order_line).

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| order numbers | 1,000 numbers all match HCS- and 6 allowed characters |
| order numbers | No number contains I, O, 0 or 1 |
| status messages | Paid and cancelled orders show their messages whatever the session id |
| status messages | A pending order shows "Your payment is being confirmed." only with a matching session id and a complete page, or a matching id and Stripe unreachable |
| status messages | A pending order with no session id, a different one, or an open page shows "This order hasn't been paid yet." |

Database writes, locking, Stripe integration and Demo's reset are covered by the CON-6 and CON-21 integration tests.
