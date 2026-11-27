# Demo

Module design for the Demo component in [ARCHITECTURE.md](../ARCHITECTURE.md#demo): the starting data and putting it back. Written in milestone 1 for the setup command with the skeleton's starting data; the full starting data comes in milestone 3 and the daily reset in milestone 8.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| starting data | src/demo/starting-data.ts | The starting accounts, categories, products, stock, carts and orders |
| reset | src/demo/reset.ts | Putting the starting data back in one transaction |
| setup command | src/demo/setup-command.ts | The owner's setup command, npm run setup |
| starting pictures | public/pictures/ | The starting products' image files, served by the store |

The public functions are exported from src/demo/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
function resetToStartingData(): Promise<void>; // used by the setup command, and by CON-16 from milestone 8
```

## DATA

Demo owns no tables in milestone 1; the time of the last reset comes with the daily reset. Its starting data is code, in starting-data.ts:

- One category, Cooking, with the fixed id cat-cooking, and the demo customer with the fixed id acct-demo-customer.
- One product, Titanium Mug, with the fixed id prod-titanium-mug, at ¥2,400, 10 in stock, with one picture, public/pictures/titanium-mug.jpg, given as PUBLIC_ADDRESS followed by /pictures/titanium-mug.jpg (Starting pictures in Design rules).
- The demo customer Kenji Mori, customer@demo.hoshizora.example, password lakeside-demo-1, with no saved address. These are the values tests/support/starting-data.ts relies on and GUIDE.md lists.
- No carts and no orders.

## BEHAVIOR

- resetToStartingData opens one transaction with a time limit of 30 seconds and, in it, takes the reset lock with pg_advisory_xact_lock so two resets never run at once, then replaces, in this order, orders (CON-21), carts (CON-20), stock (CON-19), the catalogue (CON-18) and accounts (CON-17). From milestone 8 it first locks every order and ends every open payment page as CON-21 says.
- The setup command runs prisma migrate deploy, then resetToStartingData, and prints one line saying the store is set up. It ends with exit code 1 and the error's message on any failure. It is run with tsx, which package.json adds, since Node.js alone can't follow the project's @/ imports.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| starting data | Every product's category and every cart's customer and product exist in the starting data |
| starting data | Every starting picture address is PUBLIC_ADDRESS followed by a file that exists in public/pictures |

What the reset leaves in the database is covered by the CON-17 to CON-21 integration tests.
