# Cart

Module design for the Cart component in [ARCHITECTURE.md](../ARCHITECTURE.md#cart): what each customer means to buy, and whether it can be bought. Written in milestone 1 for a customer's cart only; visitor carts, changing and removing lines, and joining carts at login come in milestone 4. The From column says which slice of milestone 1 builds each part.

## MODULES

| Module | File | Job | From |
| --- | --- | --- | --- |
| customer cart | src/cart/customer-cart.ts | addToCart and customerCart; cartForPaying and emptyCart from slice 5 | Slice 4 |
| checking | src/cart/checking.ts | checkCart, building the checked cart from lines, products and available counts | Slice 4 |
| starting carts | src/cart/starting-carts.ts | replaceWithStartingCarts, replacing every customer cart with Demo's | Slice 4 |
| schema | prisma/schema/cart.prisma | Cart's cart_line table | Slice 4 |

The public functions are exported from src/cart/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
import type { CartProduct } from "@/catalogue";
import type { DatabaseClient } from "@/environment";

type LineProblem = { kind: "only-available"; available: number } | { kind: "no-longer-available" } | { kind: "out-of-stock" };

interface CheckedLine { productId: string; name: string; price: number; quantity: number; lineTotal: number; problem: LineProblem | null }
interface CheckedCart { lines: CheckedLine[]; subtotal: number; canCheckOut: boolean }

type AddOutcome = { ok: true; cart: CheckedCart } | { ok: false; refusal: "only-available"; available: number } | { ok: false; refusal: "no-longer-available" };
function addToCart(customerId: string, productId: string, quantity: number): Promise<AddOutcome>; // Slice 4, CON-5
function customerCart(customerId: string): Promise<CheckedCart>;                                  // Slice 4, CON-5

function checkCart(lines: { productId: string; quantity: number }[], products: Map<string, CartProduct>, available: Map<string, number>): CheckedCart; // Slice 4, pure; exported for its unit test

function cartForPaying(transaction: DatabaseClient, customerId: string): Promise<CheckedCart>;     // Slice 5, CON-10, locks as in CON-9
function emptyCart(transaction: DatabaseClient, customerId: string): Promise<void>;                // Slice 5, CON-10

interface StartingCartLine { productId: string; quantity: number }
interface StartingCart { customerId: string; lines: StartingCartLine[] }
function replaceWithStartingCarts(transaction: DatabaseClient, carts: StartingCart[]): Promise<void>; // Slice 4, CON-20
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| cart_line | customer_id text; product_id text; quantity integer, 1 or more; added_at timestamptz; primary key customer_id and product_id | One line per product (SYS-15); lines are shown in the order they were added |

The Prisma model is CartLine, mapped to these table and column names with @@map and @map. customer_id and product_id are other components' ids, kept without references. Prisma's schema can't state the 1 or more rule, so the migration that makes the table adds CHECK (quantity >= 1) by hand, wrapped in BEGIN and COMMIT.

## BEHAVIOR

- Amounts are whole numbers of yen (Money in Design rules).
- checking is the pure function checkCart(lines, products, available): CheckedCart, from the lines, Catalogue's products (CON-8) and Stock's available counts (CON-9) to a CheckedCart. It throws an error if products or available is missing an id present in lines (never substituting silent defaults, matching CON-8 and CON-9 contracts). For each line:
  - If !product.exists: name is "", price is 0, lineTotal is 0, and problem is { kind: "no-longer-available" }.
  - If product.exists && !product.onSale: name is product.name, price is product.price, lineTotal is 0, and problem is { kind: "no-longer-available" }.
  - If product.exists && product.onSale: name is product.name, price is product.price, and lineTotal is product.price * line.quantity; problem is { kind: "out-of-stock" } when available is 0, { kind: "only-available", available } when line.quantity > available, and null otherwise.
- subtotal is the sum of lineTotal across all lines. Prices are always Catalogue's current ones (SYS-18).
- canCheckOut is true only when there is at least one line, no line has a problem, and subtotal <= MAX_CHECKOUT_SUBTOTAL_YEN (99,999,999, SYS-49).
- addToCart throws if quantity is not a positive integer (Pages checks quantities against SYS-40). It runs in inTransaction(..., { timeLimitMs: 5_000 }) (since no outside call happens inside it), locks [productId] via availableToCustomer(transaction, [productId], customerId, { lock: true }) (CON-9), and reads [productId] via productsForCart(transaction, [productId]) (CON-8). It refuses with "no-longer-available" if !product.exists || !product.onSale, and with { ok: false, refusal: "only-available", available } (changing nothing) if (existing?.quantity ?? 0) + quantity > available. Otherwise it creates the line with addedAt: now() (CON-22) or updates quantity keeping addedAt. It then reads all lines of the customer's cart ordered by added_at ASC, product_id ASC, fetches their products (CON-8) and available counts with lock false (CON-9), and returns { ok: true, cart: checkCart(...) }.
- customerCart reads the customer's lines from database() ordered by added_at ASC, product_id ASC. If empty, it returns { lines: [], subtotal: 0, canCheckOut: false } without calling Catalogue or Stock; otherwise it calls productsForCart (CON-8) and availableToCustomer(..., { lock: false }) (CON-9) and returns checkCart(...).
- cartForPaying reads the customer's cart_line rows in transaction ordered by added_at ASC, product_id ASC. If empty, it returns { lines: [], subtotal: 0, canCheckOut: false } without calling Catalogue or Stock. Otherwise it calls availableToCustomer(transaction, productIds, customerId, { lock: true }) (CON-9) and productsForCart(transaction, productIds) (CON-8) sequentially inside the transaction, and returns checkCart(lines, products, available).
- emptyCart deletes every cart_line row for customerId in transaction.
- replaceWithStartingCarts deletes every cart line, then creates the starting ones with addedAt: now().

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| checking | Line totals and the subtotal are quantity times Catalogue's current price | Slice 4 |
| checking | A product that doesn't exist or is off sale is marked no longer available and left out of the subtotal | Slice 4 |
| checking | A line over the available count is marked with the count, and a line at 0 available as out of stock | Slice 4 |
| checking | An empty cart, a cart with a problem, and a subtotal of ¥100,000,000 can't check out; ¥99,999,999 can | Slice 4 |

The checking rule is a pure function, tested on its own; database reads, writes, locking and Demo's reset are covered by the CON-5, CON-10 and CON-20 integration tests. The CON-5 cases start with Demo's resetToStartingData; the off-sale case takes the starting product off sale through Environment's database client. The CON-10 cases start with resetToStartingData and addToCart, check that cartForPaying inside inTransaction returns the checked cart with the product locked as in CON-9 (tested with a second transaction waiting on the lock), and check that emptyCart leaves customerCart empty. The CON-20 case starts by adding a line through addToCart, then runs resetToStartingData, which makes Demo's real call over CON-20, and checks that customerCart is empty, so code that didn't delete existing carts would fail it.
