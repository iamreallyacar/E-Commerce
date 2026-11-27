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

The public functions are exported from src/orders/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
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

function statusMessage(status: OrderStatus, returnedSessionIdMatches: boolean, pageState: "open" | "complete" | "expired" | "stripe-unavailable" | null): string; // pure; exported for its unit test

function replaceWithStartingOrders(transaction: DatabaseClient, orders: StartingOrder[]): Promise<void>; // CON-21
```

StartingOrder is defined in the first milestone whose starting data has orders; until then replaceWithStartingOrders takes an empty list and only deletes.

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| order (orders in SQL, since order is a reserved word) | id text primary key; number text unique; customer_id text; customer_name text; ship_postcode, ship_prefecture, ship_city, ship_street, ship_building text; total integer; status text; payment_page_reference text, null until the page is open; started_at timestamptz; paid_at timestamptz null | The name and address are kept as they were at paying. The time of the last try to end a due order comes in milestone 6 |
| order_line | order_id text references order, deleted with it; position integer; product_id text; name text; quantity integer; price integer; primary key order_id and position | Names and prices as they were at paying |

## BEHAVIOR

- Order numbers are "HCS-" and 6 characters chosen with crypto's random numbers from the 32 characters 2 to 9 and A to Z without I and O (SYS-43). The order is inserted with ON CONFLICT (number) DO NOTHING, so a clash with an existing number doesn't abort the transaction; it is tried again with a new number, up to 5 times, then fails.
- startPaying runs in one transaction from Environment with a time limit of 20 seconds, longer than the one 10-second Stripe call inside it:
  1. Take the paying lock in shared mode with pg_advisory_xact_lock_shared, then read the cart with Cart's cartForPaying, which locks its products.
  2. If the cart can't check out, roll back and return "cart-cannot-be-bought" with the cart.
  3. Get the customer's name from Accounts' customerContact; an account that isn't found is a failure.
  4. Create the pending order with a new number, the address, the lines' names and prices from the cart and its total, and hold its units with Stock's holdUnits; a refusal is a failure.
  5. Ask Payments to open a page ending 30 minutes after now(), with {ORDER_NUMBER} in the success address replaced by the order number. On a refusal, log it, roll back and return "payment-not-possible". Otherwise keep the reference, commit, and return the page's address. Locking the customer's pending orders and ending an earlier one's page come with paying again in milestone 5.
- acceptPaymentNotice asks Payments to verify the notice and returns "not-stripe" when it can't. For "order-paid", in one transaction with a 5-second time limit, it locks the order with that number with SELECT ... FOR UPDATE; if the order exists and is pending, it marks it paid at now(), sells its held units with Stock's sellHeldUnits and empties the customer's cart with Cart's emptyCart. Otherwise, and for "other", nothing changes (SYS-28).
- orderForCustomer refuses with "order-not-found", without calling Stripe, when no order has that number or it belongs to another customer (SYS-33). For a pending order whose reference is the returned session id, it reads the page's state from Payments.
- Status messages: paid shows "Paid"; cancelled shows "This order was cancelled because it wasn't paid in time."; pending shows "Your payment is being confirmed." when the returned session id matches and the page reads complete, or matches and Stripe can't be reached (SYS-45), and "This order hasn't been paid yet." otherwise. Shipped and delivered show "Shipped" and "Delivered".
- replaceWithStartingOrders deletes every order and its lines, then creates the starting ones.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| order numbers | 1,000 numbers all match HCS- and 6 allowed characters |
| order numbers | No number contains I, O, 0 or 1 |
| status messages | Paid and cancelled orders show their messages whatever the session id |
| status messages | A pending order shows "Your payment is being confirmed." only with a matching session id and a complete page, or a matching id and Stripe unreachable |
| status messages | A pending order with no session id, a different one, or an open page shows "This order hasn't been paid yet." |
