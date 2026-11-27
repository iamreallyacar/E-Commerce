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
function startingData(publicAddress: string): StartingData; // slice 2; its type is written there
```

## DATA

Demo owns no tables in milestone 1; the time of the last reset comes with the daily reset. Its starting data is code, in starting-data.ts, added by the slice named:

- Slice 2: one category, Cooking, with the fixed id cat-cooking, and one product, Titanium Mug, with the fixed id prod-titanium-mug, at ¥2,400, 10 in stock, with one picture, public/pictures/titanium-mug.jpg, given as PUBLIC_ADDRESS followed by /pictures/titanium-mug.jpg (Starting pictures in Design rules).
- Slice 3: the demo customer Kenji Mori, with the fixed id acct-demo-customer, customer@demo.hoshizora.example, password lakeside-demo-1, with no saved address.
- Slices 4 and 5: no carts and no orders.

These are the values tests/support/starting-data.ts relies on and GUIDE.md lists.

## BEHAVIOR

- resetToStartingData opens one transaction with inTransaction and a time limit of 30 seconds (RESET_TIME_LIMIT_MS) and, in it, takes the reset lock with `SELECT pg_advisory_xact_lock(RESET_LOCK_KEY)` through $executeRaw, since the function returns void, which $queryRaw can't read, on a fixed bigint key, so two resets never run at once. In slice 1 it then does nothing more and commits. Each later slice adds its component's part after the lock, keeping the order of step 3 of the "Demo reset and setup" walkthrough in ARCHITECTURE.md: orders (CON-21), carts (CON-20), stock (CON-19), the catalogue (CON-18), then accounts (CON-17). From milestone 8 it first locks every order and ends every open payment page as CON-21 says. A failure anywhere rolls the whole reset back and propagates.
- npm run setup is `prisma migrate deploy && tsx --env-file-if-exists=.env src/demo/setup-command.ts`, with tsx added to package.json, since Node.js alone can't follow the project's @/ imports. Settings already in the environment, as system tests give them, win over .env, both here and in prisma.config.ts, since process.loadEnvFile doesn't replace a value already set.
- setup-command.ts calls resetToStartingData, prints "The store is set up.", and calls disconnectDatabase so the process ends. On any failure it prints the error with its message and ends with exit code 1, so the owner sees what went wrong. The reset's first use of the database checks every setting, so wrong settings stop the command with the SettingsError naming each one; setup needs all four settings, like the store. prisma migrate deploy runs before that check, which is accepted: it needs only DATABASE_URL, and applies the same migrations the build does, so a run stopped by a wrong Stripe setting leaves nothing that the next run or deploy wouldn't apply anyway.

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| starting data | Every product's category exists in the starting data | Slice 2 |
| starting data | Every starting picture address is PUBLIC_ADDRESS followed by a file that exists in public/pictures | Slice 2 |

The reset and setup command have no unit tests. In slice 1, whose reset does nothing but take the lock, the setup command is run by hand in its task and in CI. What the reset leaves in the database is covered by the CON-17 to CON-21 integration tests from slice 2, the setup command by the system tests that run it through setUpStore in tests/support/store-setup.ts from slice 5, and the reset lock by the CON-16 integration tests in milestone 8, when two requests can first start a reset at once.
