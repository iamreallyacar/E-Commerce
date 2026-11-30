# Stock

Module design for the Stock component in [ARCHITECTURE.md](../ARCHITECTURE.md#stock): how many of each product there are and who holds them. Written in milestone 1; the low-stock list and staff stock changes come in milestone 3, and ending holds in milestone 6. The From column says which slice of milestone 1 builds each part.

## MODULES

| Module | File | Job | From |
| --- | --- | --- | --- |
| availability | src/stock/availability.ts | countAvailable, the pure counting rule, and productNumbers; availableToCustomer, with or without locking, from slice 4 | Slice 2 |
| holds | src/stock/holds.ts | Holding units for an order, and selling them | Slice 5 |
| starting stock | src/stock/starting-stock.ts | Replacing all stock with Demo's | Slice 2 |
| schema | prisma/schema/stock.prisma | Stock's tables, both made in slice 2, since replacing the stock removes every hold | Slice 2 |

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

interface StartingStock { productId: string; units: number }
function replaceWithStartingStock(transaction: DatabaseClient, stock: StartingStock[]): Promise<void>; // CON-19
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| stock | product_id text primary key; units integer, 0 or more | One row per product; a product with no row has no stock |
| hold | order_id text; product_id text; customer_id text; units integer, 1 or more; primary key order_id and product_id | product_id, order_id and customer_id are other components' ids, kept without references |

The Prisma models are Stock and Hold, mapped with @@map and @map. Prisma's schema can't state the 0 or more and 1 or more rules, so the migration that makes the tables adds them as CHECK constraints by hand.

## BEHAVIOR

- The count available to a customer is the stock minus the units held by other customers' orders, never below 0, so a customer's own held units count as available to them (SYS-25). For no customer, every hold counts.
- A product with no stock row has stock 0.
- productNumbers answers for every id asked for, so an id with no stock row and no holds gets stock 0, held 0 and available 0. held is the sum of every hold's units on the product, whoever holds them; available is countAvailable for the viewer. It reads in the caller's database client and takes no locks. Asked for no ids, it returns an empty map without a query.
- With lock true, availableToCustomer first locks the stock rows of the requested products in ascending product_id order with SELECT product_id, units FROM stock WHERE product_id = ANY(...) ORDER BY product_id ASC FOR UPDATE through $queryRaw, so locks are always taken in one fixed order (Lock order in Design rules), then reads their holds and returns countAvailable for every requested id (0 when there is no stock row). With lock false, it reads stock and holds without locking and returns each requested id's countAvailable. Asked for no ids, it returns an empty map without a query, and it deduplicates productIds. Locking only means something inside a transaction; the caller provides it.
- holdUnits checks that units is non-empty (returning { ok: true } without a query when empty), throws if any entry has units that is not a positive integer or if units contains duplicate productId values, and locks the requested products' stock rows in ascending product_id order by calling availableToCustomer(transaction, productIds, customerId, { lock: true }). It checks each entry in order: if entry.units > available, it returns { ok: false, refusal: "not-enough-available", productId: entry.productId } without inserting any holds. Otherwise it inserts all holds via transaction.hold.createMany and returns { ok: true }. Orders treats that refusal as a failure, because CON-10's lock means it can't happen.
- sellHeldUnits reads the order's holds ordered by product_id ASC; if empty, it returns. Otherwise it locks those products' stock rows in ascending product_id order with SELECT product_id, units FROM stock WHERE product_id = ANY(...) ORDER BY product_id ASC FOR UPDATE (keeping Lock order in Design rules), lowers each product's stock.units by its held units, and deletes the order's holds.
- replaceWithStartingStock deletes every hold and every stock row, then creates the starting stock.

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| availability | Available is stock minus other customers' holds | Slice 2 |
| availability | A customer's own held units count as available to them | Slice 2 |
| availability | Available never goes below 0 | Slice 2 |
| availability | With no customer, every hold counts | Slice 2 |

The counting rule is a pure function in availability, tested on its own; reading and locking rows is covered by the CON-7, CON-9, CON-11 and CON-19 integration tests. The CON-7 cases start with Demo's resetToStartingData. Until holdUnits comes in slice 5, the second CON-7 case puts in place a hold of 1 unit by another customer through Environment's database client, and checks that productNumbers gives 1 held and 9 available to a visitor, and 10 to the holder (WRITING INTEGRATION TESTS in [TESTING.md](../TESTING.md)). The CON-9 cases start with resetToStartingData, checking unlocked availability for the demo customer and checking that a second inTransaction with lock true waits until the first transaction ends. The CON-11 cases start with resetToStartingData, check that holdUnits for 1 unit inside inTransaction raises held by 1 and leaves stock unchanged, that sellHeldUnits lowers both stock and held by 1, and that holdUnits for more than available returns "not-enough-available" without adding holds. The CON-19 case first adds through the database client, outside any transaction so they are committed before the reset starts, a hold and a stock row for a product that isn't in the starting data, then runs resetToStartingData, which makes Demo's real call over CON-19, and checks that the extra product's numbers are back to 0 stock and 0 held and the starting product's are 10 and 0, so code that only added would fail it.
