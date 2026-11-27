# Stock

Module design for the Stock component in [ARCHITECTURE.md](../ARCHITECTURE.md#stock): how many of each product there are and who holds them. Written in milestone 1; the low-stock list and staff stock changes come in milestone 3, and ending holds in milestone 6.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| availability | src/stock/availability.ts | Available counts, with or without locking, worked out by the pure function countAvailable(stock, holds, customerId) |
| holds | src/stock/holds.ts | Holding units for an order, and selling them |
| starting stock | src/stock/starting-stock.ts | Replacing all stock with Demo's |

The public functions are exported from src/stock/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
interface ProductNumbers { stock: number; held: number; available: number }

function productNumbers(db: DatabaseClient, productIds: string[], viewerCustomerId: string | null): Promise<Map<string, ProductNumbers>>; // CON-7
function availableToCustomer(db: DatabaseClient, productIds: string[], customerId: string | null, options: { lock: boolean }): Promise<Map<string, number>>; // CON-9

interface UnitsToHold { productId: string; units: number }
type HoldOutcome = { ok: true } | { ok: false; refusal: "not-enough-available"; productId: string };
function countAvailable(stock: number, holds: { customerId: string; units: number }[], customerId: string | null): number; // pure; exported for its unit test
function holdUnits(transaction: DatabaseClient, orderId: string, customerId: string, units: UnitsToHold[]): Promise<HoldOutcome>; // CON-11
function sellHeldUnits(transaction: DatabaseClient, orderId: string): Promise<void>; // CON-11

function replaceWithStartingStock(transaction: DatabaseClient, stock: { productId: string; units: number }[]): Promise<void>; // CON-19
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| stock | product_id text primary key; units integer, 0 or more | One row per product; a product with no row has no stock |
| hold | order_id text; product_id text; customer_id text; units integer, 1 or more; primary key order_id and product_id | product_id and order_id are other components' ids, kept without references |

## BEHAVIOR

- The count available to a customer is the stock minus the units held by other customers' orders, never below 0, so a customer's own held units count as available to them (SYS-25). For no customer, every hold counts.
- A product with no stock row has stock 0.
- With lock true, availableToCustomer first locks the stock rows of the products asked for, in order of product id, with SELECT ... FOR UPDATE, so locks are always taken in one fixed order (Lock order in Design rules). Locking only means something inside a transaction; the caller provides it.
- holdUnits checks each product's available count for that customer under the same lock and refuses with "not-enough-available" naming the first product short, adding no holds. Orders treats that refusal as a failure, because CON-10's lock means it can't happen.
- sellHeldUnits lowers each held product's stock by its held units and deletes the order's holds.
- replaceWithStartingStock deletes every hold and every stock row, then creates the starting stock.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| availability | Available is stock minus other customers' holds |
| availability | A customer's own held units count as available to them |
| availability | Available never goes below 0 |
| availability | With no customer, every hold counts |

The counting rule is a pure function in availability, tested on its own; reading and locking rows is covered by the CON-7, CON-9 and CON-11 integration tests.
