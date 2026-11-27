# Cart

Module design for the Cart component in [ARCHITECTURE.md](../ARCHITECTURE.md#cart): what each customer means to buy, and whether it can be bought. Written in milestone 1 for a customer's cart only; visitor carts, changing and removing lines, and joining carts at login come in milestone 4.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| customer cart | src/cart/customer-cart.ts | Adding to, showing and emptying a customer's cart |
| checking | src/cart/checking.ts | Building the checked cart from lines, products and available counts |
| starting carts | src/cart/starting-carts.ts | Replacing every customer cart with Demo's |

The public functions are exported from src/cart/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
type LineProblem = { kind: "only-available"; available: number } | { kind: "no-longer-available" } | { kind: "out-of-stock" };

interface CheckedLine { productId: string; name: string; price: number; quantity: number; lineTotal: number; problem: LineProblem | null }
interface CheckedCart { lines: CheckedLine[]; subtotal: number; canCheckOut: boolean }

type AddOutcome = { ok: true; cart: CheckedCart } | { ok: false; refusal: "only-available"; available: number } | { ok: false; refusal: "no-longer-available" };
function addToCart(customerId: string, productId: string, quantity: number): Promise<AddOutcome>; // CON-5
function customerCart(customerId: string): Promise<CheckedCart>;                                  // CON-5

function checkCart(lines: { productId: string; quantity: number }[], products: Map<string, CartProduct>, available: Map<string, number>): CheckedCart; // pure; exported for its unit test

function cartForPaying(transaction: DatabaseClient, customerId: string): Promise<CheckedCart>;     // CON-10, locks as in CON-9
function emptyCart(transaction: DatabaseClient, customerId: string): Promise<void>;                // CON-10

function replaceWithStartingCarts(transaction: DatabaseClient, carts: { customerId: string; lines: { productId: string; quantity: number }[] }[]): Promise<void>; // CON-20
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| cart_line | customer_id text; product_id text; quantity integer, 1 or more; added_at timestamptz; primary key customer_id and product_id | One line per product (SYS-15); lines are shown in the order they were added |

## BEHAVIOR

- Amounts are whole numbers of yen (Money in Design rules).
- checking is the pure function checkCart(lines, products, available): CheckedCart, from the lines, Catalogue's products (CON-8) and Stock's available counts (CON-9) to a CheckedCart. A line whose product doesn't exist or is off sale has "no-longer-available" and costs nothing; one with 0 available has "out-of-stock"; one over the available count has "only-available" with the count. Prices are always Catalogue's current ones (SYS-18).
- canCheckOut is true only when there is at least one line, no line has a problem, and the subtotal is at most ¥99,999,999 (SYS-49).
- addToCart adds the quantity to the product's line, or makes the line. It refuses with "only-available" and changes nothing when the line would then hold more than are available to the customer, and with "no-longer-available" for a product that doesn't exist or is off sale. The check and the write run in one transaction with the product locked through availableToCustomer, with a time limit of 5 seconds, since no outside call happens inside it.
- cartForPaying reads the lines and checks them with lock true, inside Orders' transaction.
- emptyCart deletes every line of the customer's cart.
- replaceWithStartingCarts deletes every cart line, then creates the starting ones.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| checking | Line totals and the subtotal are quantity times Catalogue's current price |
| checking | A product that doesn't exist or is off sale is marked no longer available and left out of the subtotal |
| checking | A line over the available count is marked with the count, and a line at 0 available as out of stock |
| checking | An empty cart, a cart with a problem, and a subtotal of ¥100,000,000 can't check out; ¥99,999,999 can |
