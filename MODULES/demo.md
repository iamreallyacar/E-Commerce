# Demo

Module design for the Demo component in [ARCHITECTURE.md](../ARCHITECTURE.md#demo): the starting data and putting it back. Milestone 1 slice 1 writes the reset with no component parts and the setup command; slices 2 to 5 each add the skeleton's starting data for the components they build, and its part of the reset; the full starting data comes in milestone 3 and the daily reset in milestone 8.

## MODULES

| Module | File | Job | From |
| --- | --- | --- | --- |
| reset | src/demo/reset.ts | Putting the starting data back in one transaction | Slice 1 |
| setup command | src/demo/setup-command.ts | The owner's setup command, npm run setup | Slice 1 |
| starting data | src/demo/starting-data.ts | The starting accounts, categories, products, stock, carts and orders | Slice 2 |
| starting pictures | public/pictures/ | The starting products' image files, served by the store | Slice 2 |

The public functions are exported from src/demo/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
function resetToStartingData(): Promise<void>; // slice 1; used by the setup command, and by CON-16 from milestone 8
```

starting-data.ts has one function, used only by reset.ts and its own unit tests, so index.ts doesn't export it. Its types are the ones Accounts, Catalogue, Stock, Cart and Orders give for CON-17 to CON-21, so the starting data can't drift from what they accept.

```ts
import type { StartingAccount } from "@/accounts";
import type { StartingCart } from "@/cart";
import type { StartingCategory, StartingProduct } from "@/catalogue";
import type { StartingOrder } from "@/orders";
import type { StartingStock } from "@/stock";

interface StartingData { accounts: StartingAccount[]; categories: StartingCategory[]; products: StartingProduct[]; stock: StartingStock[]; carts: StartingCart[]; orders: StartingOrder[] } // accounts from slice 3, carts from slice 4, orders from slice 5
function startingData(publicAddress: string): StartingData; // slice 2
```

## DATA

Demo owns no tables in milestone 1; the time of the last reset comes with the daily reset. Its starting data is code, in starting-data.ts, added by the slice named:

- Slice 2: one category, Cooking, with the fixed id cat-cooking, and one product, Titanium Mug, with the fixed id prod-titanium-mug, at ¥2,400, 10 in stock, with the description "A 450 ml titanium mug that weighs 70 g and can go straight on a stove.", added at the fixed time new Date("2026-11-01T09:00:00+09:00") so the list's order is the same after every reset, and with one picture, public/pictures/titanium-mug.jpg, given as PUBLIC_ADDRESS followed by /pictures/titanium-mug.jpg (Starting pictures in Design rules). The picture is drawn for the project with ImageMagick, so it borrows nothing from elsewhere, and is a JPEG under 100 KB.
- Slice 3: the demo customer Kenji Mori, with the fixed id acct-demo-customer, customer@demo.hoshizora.example, password lakeside-demo-1, role customer, with no saved address. The password is in the code on purpose: it is the public demo password GUIDE.md lists, not a secret. Slice 3 adds the id to DEMO_CUSTOMER in tests/support/starting-data.ts.
- Slices 4 and 5: no carts and no orders.

These are the values GUIDE.md lists and tests rely on. Slice 2 adds to tests/support/starting-data.ts the category's id, and the product's id, price in yen, stock and picture path, beside its name and shown price, so integration and system tests take them from one place.

## BEHAVIOR

- resetToStartingData opens one transaction with inTransaction and a time limit of 30 seconds (RESET_TIME_LIMIT_MS) and, in it, takes the reset lock with `SELECT pg_advisory_xact_lock(RESET_LOCK_KEY)` through $executeRaw, since the function returns void, which $queryRaw can't read, on a fixed bigint key, so two resets never run at once. In slice 1 it then does nothing more and commits. Slice 2 builds startingData(settings().publicAddress) before opening the transaction, since it needs no database, and adds, after the lock, Stock's replaceWithStartingStock (CON-19), then Catalogue's replaceWithStartingCatalogue (CON-18). Slice 3 adds Accounts' replaceWithStartingAccounts (CON-17) last, which hashes the demo password inside the transaction; the argon2id spike measured a hash at 21 to 39 milliseconds on Vercel, though not inside a transaction on Neon, which leaves it far inside the 30 seconds. Slice 4 adds Cart's replaceWithStartingCarts(transaction, data.carts) (CON-20) ahead of Stock, keeping the reset order below. Slice 5 adds Orders' replaceWithStartingOrders(transaction, data.orders) (CON-21) first after the lock, ahead of Cart. Because the picture addresses come from PUBLIC_ADDRESS, the setup command for the live demo is run with the live demo's settings, including its https:// PUBLIC_ADDRESS, and run again whenever PUBLIC_ADDRESS changes, or the stored addresses point at the old one. Each later slice adds its component's part after the lock, keeping the order of step 3 of the "Demo reset and setup" walkthrough in ARCHITECTURE.md: orders (CON-21), carts (CON-20), stock (CON-19), the catalogue (CON-18), then accounts (CON-17). From milestone 8 it first locks every order and ends every open payment page as CON-21 says. A failure anywhere rolls the whole reset back and propagates.
- npm run setup is `prisma migrate deploy && tsx --env-file-if-exists=.env src/demo/setup-command.ts`, with tsx added to package.json, since Node.js alone can't follow the project's @/ imports. Settings already in the environment, as system tests give them, win over .env, both here and in prisma.config.ts, since process.loadEnvFile doesn't replace a value already set.
- setup-command.ts calls resetToStartingData, prints "The store is set up.", and calls disconnectDatabase so the process ends. On any failure it prints the error with its message and ends with exit code 1, so the owner sees what went wrong. The reset's first use of the database checks every setting, so wrong settings stop the command with the SettingsError naming each one; setup needs all four settings, like the store. prisma migrate deploy runs before that check, which is accepted: it needs only DATABASE_URL, and applies the same migrations the build does, so a run stopped by a wrong Stripe setting leaves nothing that the next run or deploy wouldn't apply anyway.

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| starting data | Every product's category exists in the starting data | Slice 2 |
| starting data | Every starting picture address is PUBLIC_ADDRESS followed by a file that exists in public/pictures | Slice 2 |
| starting data | Every starting product has exactly one stock entry, and every stock entry names a starting product | Slice 2 |

The reset and setup command have no unit tests. In slice 1, whose reset does nothing but take the lock, the setup command is run by hand in its task and in CI. What the reset leaves in the database is covered by the CON-17 to CON-21 integration tests from slice 2, the setup command by the system tests that run it through setUpStore in tests/support/store-setup.ts from slice 5, and the reset lock by the CON-16 integration tests in milestone 8, when two requests can first start a reset at once.
