# Tasks

## STATUS

Current layer: milestone 2 (Accounts), on branch milestone-2. Step 1 (top-down tests) is done and slices 1 to 4 are ready to be worked on, starting with slice 1 step 2 (module design). Milestone 1 (the walking skeleton) passed its climb, review, and sign-off on 2026-12-01 and is merged into main. The top three layers have passed their gates, and the owner agreed MILESTONES on 2026-11-27.

| Layer or milestone | Approved |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00, again 2026-11-26 after SYS-45 covered the confirmation while Stripe is down, and again 2026-11-27 after SYS-46 and SYS-53 limited https:// to the live demo |
| Architecture | 2026-11-26, passed again 2026-11-27 after the https:// changes of SYS-46 and SYS-53, the Secure login cookie and PUBLIC_ADDRESS |
| Milestone 1 (Walking skeleton) | 2026-12-01 (slices 1 to 3 approved 2026-11-27, slices 4 to 5 approved 2026-11-30) |

## MILESTONES

Each milestone delivers the SYS items in its row: by its end, every check of those items passes as a system test. An item is delivered in the milestone where its last check can pass, so many items are built in an earlier milestone and finished in a later one, which the Builds column shows. Items that cover the whole store, such as the entry rules (SYS-40, SYS-41), who can open each page (SYS-42) and screens and browsers (SYS-48, SYS-51), are built and tested for each page as it is added and delivered in milestone 9, once every page exists. An acceptance criterion's test is written in the milestone that puts the last thing it needs in place.

| Milestone | Delivers | Builds, finished later | Components |
| --- | --- | --- | --- |
| 1. Walking skeleton | SYS-50, SYS-53 | SYS-2, SYS-9, SYS-15, SYS-22, SYS-23, SYS-25 to SYS-27, SYS-29, SYS-46, SYS-47 | All nine |
| 2. Accounts | SYS-1 to SYS-3, SYS-8 | SYS-4 (its order history check, milestone 6), SYS-5 (across the reset, milestone 8), SYS-6 and SYS-7 (on every staff page, milestone 7) | Pages, Accounts, Demo, Environment |
| 3. Catalogue and staff catalogue tools | SYS-9 to SYS-14, SYS-36, SYS-46 | SYS-35 (held units and past orders, milestone 6) | Pages, Catalogue, Stock, Demo, Environment |
| 4. Cart | SYS-15, SYS-16, SYS-19 to SYS-21 | SYS-17 (own held units, milestone 5; products gone after a reset, milestone 8) | Pages, Cart, Catalogue, Stock, Accounts, Environment |
| 5. Checkout and paying | SYS-18, SYS-22 to SYS-26, SYS-28, SYS-43, SYS-49 | SYS-27 (shown in the order history, milestone 6), SYS-45 (Stripe unreachable when opening a page, a forged notice) | Pages, Cart, Catalogue, Stock, Orders, Payments, Accounts, Environment |
| 6. Confirmation, holds ending and order history | SYS-4, SYS-27, SYS-29 to SYS-31, SYS-33, SYS-35 | SYS-45 (a late notice, Stripe unreachable when checking or ending a page) | Pages, Orders, Stock, Cart, Catalogue, Payments, Environment |
| 7. Staff orders and overview | SYS-6, SYS-7, SYS-32, SYS-34, SYS-37, SYS-38 | None | Pages, Orders, Accounts, Catalogue, Stock |
| 8. Demo reset | SYS-5, SYS-17, SYS-39, SYS-45 | None | Pages, Demo, Accounts, Catalogue, Stock, Cart, Orders, Payments, Environment |
| 9. The whole store on the live demo | SYS-40 to SYS-42, SYS-44, SYS-47, SYS-48, SYS-51, SYS-52, SYS-54 | None | Pages, and any component a gap is found in |

- Walking skeleton path: the owner runs the setup command, which loads one category, one product whose picture is one of the store's own image files (Starting pictures in Design rules in ARCHITECTURE.md), and the demo customer. On the live vercel.app address, a visitor opens the product list, logs in as the demo customer, adds the product to the cart, enters an address, pays with Stripe's test card on Stripe's page, and sees the confirmation say "Paid" once Stripe's notice arrives. A live-mode Stripe key fails the build. Registration, search, cart changes, the end of holds, the reset and the staff pages are left out.
- Walking skeleton project setup: the Next.js app with strict TypeScript, the first file in MODULES/ for each component, the trace check script, VERIFICATION TOOLS in [AGENTS.md](AGENTS.md) and TESTING.md, DEVELOPER SETUP and the demo address and accounts in GUIDE.md, and a GitHub Actions run of lint, type-check, every test level and the trace check on every push and pull request.
- Order: staff catalogue tools come in milestone 3, before the cart, because the cart and checkout checks change prices and take products off sale (SYS-17, SYS-18, SYS-32). Milestone 2 adds the staff overview as an empty page, so the access checks of SYS-1 and SYS-2 can pass, and milestone 7 fills it.
- Moved time: checks that need a time, such as 30 minutes after paying or 04:00 Japan time, move the clock through Environment's test build, as COMPONENTS in [ARCHITECTURE.md](ARCHITECTURE.md#environment) allows.

## HANDOVER

2026-12-01, Milestone 2 (Accounts) step 1 is complete on branch milestone-2: all 20 acceptance tests (REQ-3.1 to REQ-3.5, REQ-4.1, REQ-4.2, REQ-4.5, REQ-4.6, REQ-5.2 to REQ-5.4, REQ-6.1 to REQ-6.4, REQ-7.1 to REQ-7.4), 21 system tests (SYS-1 to SYS-8), and 12 integration todo cases (CON-3, CON-17, CON-22) were written, confirmed failing, marked expected to fail, and verified with the trace check. Next is Milestone 2 slice 1 step 2: module design for Environment's movable test clock, Demo's starting staff account, and Pages' empty staff overview (with slice 2: registration and logout; slice 3: password-guessing lockout; slice 4: profile page and 7-day login expiry).

- Waiting on the owner: switch Vercel's production branch from milestone-1 back to main (Deploying in Hosting in ARCHITECTURE.md), and check the GitHub Actions CI run on main (including WebKit and Edge). Live setup is step 5 of DEVELOPER SETUP in GUIDE.md, and counts as done only when the output names the neon.tech host. Integration test code is written test-first in the build task that completes it, never marked (WRITING INTEGRATION TESTS in TESTING.md).

- The live settings are in Vercel and in the git-ignored .env.live; live setup is step 5 of DEVELOPER SETUP in GUIDE.md. The Vercel project was imported while main had no app, so its Framework Preset had to be changed to Next.js by hand.
- The repository is private, so CI results can be read only on GitHub's website, unless the GitHub CLI is installed and logged in (`gh auth login`).
- The local .env has STRIPE_WEBHOOK_SECRET and PUBLIC_ADDRESS, which the dev server's start check needs.
- Low findings still open:
  - Workflow: Going back up and Test changes both ask for the owner's agreement to the same test change.
  - SYS-46 and SYS-53: no check that http://localhost still starts; SYS-53 could point to SYS-46 for the refusal at start; SYS-46's check tries only http://store.example; the connections intro restates the localhost exception; SYS-53 says every cookie where the Logins rule says the login cookie; SYS-53 serves REQ-5.1 only loosely.
  - Slices: slice 4 has no redeploy of its own.
  - Slice 1 module design: instrumentation.ts must keep its settings check inside its nodejs branch.
  - Slice 3: MODULES/accounts.md restates SYS-40's email rule for isEmailShaped instead of pointing to it.
  - Slice 4: MODULES/pages.md still lists only GET for /products/[id] after adding addToCartFromProduct; /cart does not yet show the SYS-49 over-limit message (left for milestone 5); MODULES/cart.md could clarify whether checkCart is exported only from src/cart/checking.ts like countAvailable in Stock; MODULES/pages.md leaves AddToCartButton's internal state and productId wiring to the builder.
  - Slice 5: MODULES/pages.md specifies >100-char messages for City and Street address while SYSTEM.md SYS-40 only lists the empty-entry messages; MODULES/pages.md's /login table row still says "on success the product list" instead of mentioning returning to a safe next path, and continueToReview omits the exact non-customer return shape; MODULES/orders.md's replaceWithStartingOrders defers the exclusive paying lock and ending open payment pages to milestone 8.
  - Milestone 1 review: MODULES/cart.md UNIT TESTS omits the 5th unit test in src/cart/checking.test.ts (missing product id throws); MODULES/stock.md could note that countAvailable is exported only from src/stock/availability.ts, not index.ts; MODULES/orders.md UNIT TESTS row for status messages omits shipped and delivered; MODULES/pages.md type block uses AccountView without importing it; src/app/checkout/address-form.tsx and src/app/checkout/review/pay-form.tsx omit role="alert" on form-level error messages; TESTING.md omits CON-21 from connections calling the real Stripe sandbox; scripts/trace-check.ts only checks the first CON describe title in an integration test file and does not separate test.fail/test.skip counts or match test.fixme/it.skip; tests/system/sys-50-test-payments-only.spec.ts comment doesn't note SYS-26's declined test card is checked in milestone 5; tests/system/sys-29-confirmation.spec.ts return URL regex could match /orders/HCS-... specifically; tests/system/sys-46-settings.command.spec.ts temp copy cleanup could use try/finally and force: true; tests/integration/con-06-pages-orders.test.ts doesn't assert order.lines or order.shippingAddress from orderForCustomer.
- Pages read their data inside Suspense boundaries, which Next.js fills in with JavaScript, so with JavaScript off a page shows only "Loading…". No requirement asks for pages without JavaScript.
- Next.js's route announcer has role alert on every page, so tests find a message such as the login refusal by its text, not by role.
- For slice 2 on: if one component's tables reference another's, the reset's order (orders first, accounts last) can't reload them; settle it with the first such table.
- For milestone 3: staff product edits must not refuse the starting pictures' http://localhost addresses on a local run (SYS-40's https:// rule); check only the pictures a staff member changed, or go back up to SYS-40.
- Low: pg warns that sslmode=require in Neon's addresses will mean less in pg 9; changing it to sslmode=verify-full in DATABASE_URL and DIRECT_DATABASE_URL, on Vercel and in .env.live, keeps today's checking and ends the warning.
- Known: WebKit and Edge run only in CI. npm audit's ReDoS advisory in effect, used only by Prisma's config loader, is left, since its fix downgrades Prisma to 6.
- Hosting: Vercel's Hobby plan and Neon's free plan, both in Singapore (Hosting in [ARCHITECTURE.md](ARCHITECTURE.md#hosting)). The Vercel project and the Neon project, neondb in Singapore, were made in slice 2's first deploy.
- Stripe: a test-mode sandbox named Hoshizora Camp Supply, set to Japan. Its test secret key is STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo, copied into the git-ignored .env; CI gets it as a repository secret the owner adds. The Stripe CLI v1.55.15 in /usr/local/bin is logged in to it.

## TASK LIST

| Task | Status |
| --- | --- |
| Draft the requirements layer | done |
| Settle the open decisions | done |
| Run the requirements check and fix what fails | done |
| First subagent review of the requirements, findings fixed | done |
| Subagent review of the requirements for the gate, findings fixed and rechecked | done |
| Requirements approval gate | passed 2026-11-26 |
| Draft the system design layer in SYSTEM.md, sorting TO SORT | done |
| Settle the open decisions | done |
| Go back up: lowest price ¥50 in REQ-26.3 and REQ-30.2, requirements gate passed again | passed 2026-11-26 |
| Go back up: clashes found by the system design review, requirements gate passed again | passed 2026-11-26 |
| Run the system design check and fix what fails | done |
| Subagent review of the system design, findings fixed | done, two rounds |
| System design approval gate | passed 2026-11-26 |
| Choose the stack and hosting | done |
| Write the architecture layer in ARCHITECTURE.md, starting from TO SORT | done |
| Move hosting to Vercel and Neon, two subagent reviews against SYSTEM.md and REQUIREMENTS, findings fixed | done |
| Go back up: SYS-39 reset at the first use after 04:00, system design gate passed again | passed 2026-11-26 |
| Run the Stripe Checkout spike and record the result | done |
| Run the Vercel and Neon spike and record the result | done |
| Go back up: SYS-45 confirmation while Stripe is down and SYS-5 lockout across the reset, system design gate passed again | passed 2026-11-26 |
| Run the architecture check and fix what fails | done |
| Subagent review of the architecture, findings fixed | done, two rounds |
| Architecture approval gate | passed 2026-11-26 |
| Write MILESTONES, starting with the walking skeleton | agreed 2026-11-27 |
| Milestone 1: set up the empty app, lint, type-check, test tools and local database | done |
| Milestone 1 step 1: system tests for the skeleton path, SYS-50 and SYS-53 | done, failing as expected; SYS-53 waits for the first deploy |
| Milestone 1 step 1: integration test cases for the connections the skeleton uses | done, as todo cases in tests/integration |
| Milestone 1 step 2: module design for all nine components, with a subagent review | done, three reviews |
| Milestone 1: split into slices, and mark the step 1 tests as expected to fail | done |
| M1 slice 1, settings, database, setup and CI: check and review the draft module design for Environment and Demo's reset and setup command (step 2) | done, three review rounds |
| M1 slice 1: tasks, and the owner's approval of the module design and tasks (step 3) | approved 2026-11-27 |
| M1 slice 1 build: Environment settings and their checks at build and start | done |
| M1 slice 1 build: the Prisma schema folder, prisma generate in the scripts, src/generated/ ignored by lint, and prisma.config.ts reading DATABASE_URL without throwing | done |
| M1 slice 1 build: Environment database client, transactions and clock, with the CON-22 integration test code, tests/support/integration-settings.ts, tests/support/integration-database.ts and their wiring in vitest.config.ts | done |
| M1 slice 1 build: Demo reset with no component parts yet, the setup command with tsx, and GUIDE.md's setup step; each later slice's starting-data task adds its component's part of the reset over its connection (CON-17 to CON-21) | done |
| M1 slice 1 build: trace check script | done |
| M1 slice 1 build: GitHub Actions CI running every check, with a PostgreSQL service and its hcs_test and hcs_system databases, the Stripe CLI, a run of npm run setup, and the STRIPE_SECRET_KEY repository secret the owner adds | done, first run green on 2026-11-27 |
| M1 slice 2, product list and product page: check and review the draft module design for Catalogue, Stock's available count, Demo's starting catalogue and stock, and Pages' showing, product list and product page, with every viewer treated as a visitor until slice 3 (step 2) | done, three review rounds |
| M1 slice 2: tasks, and the owner's approval of the module design and tasks, each build task naming the integration cases whose code it writes (step 3) | approved 2026-11-27 |
| M1 slice 2 build: trace check counts unit tests under src/app/ and src/pages-support/ against MODULES/pages.md, with its own test in scripts/trace-check.test.ts | done |
| M1 slice 2 build: Environment migrates through DIRECT_DATABASE_URL when it is set and not empty, in prisma.config.ts, with .env.example and GUIDE.md saying so | done |
| M1 slice 2 build: Stock countAvailable with its unit tests, productNumbers and replaceWithStartingStock, with prisma/schema/stock.prisma and the first migration, wrapped in BEGIN and COMMIT with its CHECK constraints | done |
| M1 slice 2 build: Catalogue listProducts, productForPage and replaceWithStartingCatalogue, with prisma/schema/catalogue.prisma and its migration, wrapped in BEGIN and COMMIT | done |
| M1 slice 2 build: Demo starting data with its unit tests, and the mug picture in public/pictures | done |
| M1 slice 2 build: Demo reset's Stock and Catalogue parts, and the new values in tests/support/starting-data.ts; writes the code of every CON-4, CON-7, CON-18 and CON-19 case, since each needs the setup this task completes | done |
| M1 slice 2 build: Pages showing's yen, with its unit test | done |
| M1 slice 2 build: Pages product list and product page, with @next/next/no-img-element turned off in eslint.config.mjs; checked by hand with npm run dev, since their system tests come in milestone 3 | done, checked on the built store at 1366 and 360 pixels |
| M1 slice 2 build: first deploy to Vercel and Neon: create the Neon database and the Vercel project first so its vercel.app address is known, register a Stripe notice endpoint for that address, set every setting including PUBLIC_ADDRESS, STRIPE_WEBHOOK_SECRET from that endpoint and DIRECT_DATABASE_URL, Neon's direct address, before the first build, then deploy, run setup on the live database, and add GUIDE.md's demo address, and remove the SYS-53 redirect test's mark after its live run | done 2026-11-27 |
| M1 slice 3, login: check the draft module design, write its tasks, and review both, for Accounts' login, Demo's starting accounts, and Pages' who is asking, login cookie and login (step 2) | done, two review rounds |
| M1 slice 3: the owner's approval of the module design and tasks (step 3) | approved 2026-11-27 |
| M1 slice 3 build: Accounts email, passwords and loginEnd with their unit tests, @node-rs/argon2 added, and prisma/schema/accounts.prisma with its migration, wrapped in BEGIN and COMMIT with its CHECK constraints | done |
| M1 slice 3 build: Accounts replaceWithStartingAccounts, Demo's starting account and the reset's Accounts part, and the demo customer's id in tests/support/starting-data.ts; checked by npm run setup and a look at the account table, since the CON-17 case also needs logIn | done |
| M1 slice 3 build: Accounts logIn and accountForToken; writes the code of every CON-3 and CON-17 case, including the three slice 3 added, since each needs logIn | done |
| M1 slice 3 build: Pages login cookie with its unit test, who is asking, the site header, and the product list and product page passing the customer's id to Catalogue | done |
| M1 slice 3 build: Pages login page, form and logInFromForm, without handing over the visitor's cart, which slice 4 adds; checked by hand with npm run dev as UNIT TESTS in MODULES/pages.md lists, since SYS-2's system tests come in milestone 2 | done, checked by hand on the built store |
| M1 slice 3 build: redeploy, run setup on the live database, then run SYS-53's live tests with the cookie test's mark removed, and once it passes commit the removal with the demo customer added to GUIDE.md's demo accounts | done 2026-11-27 |
| M1 slice 4, cart: check the draft module design, write its tasks, and review both, for Cart, Catalogue's cart products, Stock's availability with locking, Demo's starting carts, and Pages' cart (step 2) | done, two review rounds |
| M1 slice 4: the owner's approval of the module design and tasks (step 3) | approved 2026-11-30 |
| M1 slice 4 build: Stock availableToCustomer with locking; writes the code of every CON-9 case | done |
| M1 slice 4 build: Catalogue productsForCart; writes the code of every CON-8 case, including the off-sale case slice 4 added | done |
| M1 slice 4 build: Cart checkCart with its unit tests, and prisma/schema/cart.prisma with its migration, wrapped in BEGIN and COMMIT with its CHECK constraint | done |
| M1 slice 4 build: Cart replaceWithStartingCarts, Demo's starting carts and the reset's Cart part; checked by npm run setup, since the CON-20 case also needs addToCart and customerCart | done |
| M1 slice 4 build: Cart addToCart and customerCart; writes the code of every CON-5 and CON-20 case, including the two CON-5 cases slice 4 added | done |
| M1 slice 4 build: Pages Add to cart on the product page, the /cart page and the header's Cart link for customers; checked by hand with npm run dev as UNIT TESTS in MODULES/pages.md lists, since SYS-15 and SYS-17's system tests come in milestone 4 | done |
| M1 slice 5, paying, the notice and the confirmation: check the draft module design, write its tasks, and review both, for Payments, Orders, Stock's holds, Accounts' customerContact, Cart's read for paying and empty, Demo's starting orders, and Pages' address, review, confirmation and notice endpoint (step 2) | done, two review rounds |
| M1 slice 5: the owner's approval of the module design and tasks (step 3) | approved 2026-11-30 |
| M1 slice 5 build: Stock holds (holdUnits and sellHeldUnits in src/stock/holds.ts); writes the code of every CON-11 case | done |
| M1 slice 5 build: Accounts customerContact (src/accounts/customers.ts); writes the code of every CON-13 case | done |
| M1 slice 5 build: Cart cartForPaying and emptyCart (in src/cart/customer-cart.ts); writes the code of every CON-10 case | done |
| M1 slice 5 build: Payments sessionExpiry and verifyNotice with their unit tests (src/payments/session-expiry.ts and src/payments/notices.ts) | done |
| M1 slice 5 build: Payments stripeClient, openPaymentPage and readPaymentPageState (src/payments/stripe-client.ts, src/payments/payment-pages.ts, src/payments/index.ts); writes the code of every CON-12 and CON-14 case | done |
| M1 slice 5 build: Orders generateOrderNumber and statusMessage with their unit tests (src/orders/order-numbers.ts, src/orders/status-messages.ts), and prisma/schema/orders.prisma with its migration, wrapped in BEGIN and COMMIT with its CHECK constraints | done |
| M1 slice 5 build: Orders startPaying (src/orders/paying.ts) | done |
| M1 slice 5 build: Orders acceptPaymentNotice, orderForCustomer, replaceWithStartingOrders (src/orders/notices.ts, src/orders/confirmation.ts, src/orders/starting-orders.ts, src/orders/index.ts), and Demo's starting orders and reset's Orders part (src/demo/starting-data.ts, src/demo/reset.ts); writes the code of every CON-6 and CON-21 case | done |
| M1 slice 5 build: Pages address entry, prefectures, shownAddress and safeReturnPath with their unit tests (zod added, src/pages-support/prefectures.ts, src/pages-support/address-entry.ts, src/pages-support/showing.ts, src/pages-support/return-to.ts), and /login returning to safe next path | done |
| M1 slice 5 build: Pages address and review steps (src/app/checkout/ and src/app/checkout/review/), and removes the expected-to-fail mark on tests/system/sys-50-test-payments-only.spec.ts | done |
| M1 slice 5 build: Pages confirmation page (src/app/orders/[number]/page.tsx) | done |
| M1 slice 5 build: Pages Stripe notice endpoint (src/app/api/stripe/notices/route.ts), and removes the expected-to-fail mark on tests/system/sys-29-confirmation.spec.ts | done |
| M1 slice 5 build: redeploy, run setup on the live database, and pay with the test card on the live demo, checking that Stripe's notice reaches the registered endpoint and marks the order Paid | done 2026-11-30 |
| Milestone 1 steps 5 to 7: climb, review and sign-off | approved 2026-12-01 |
| Milestone 2 step 1: acceptance tests (REQ-3.1 to REQ-3.5, REQ-4.1, REQ-4.2, REQ-4.5, REQ-4.6, REQ-5.2 to REQ-5.4, REQ-6.1 to REQ-6.4, REQ-7.1 to REQ-7.4), system tests (SYS-1 to SYS-8) and integration todo cases (CON-3, CON-17, CON-22), confirmed failing and marked expected to fail | done |
| M2 slice 1, movable test clock, demo staff account and empty staff overview: module design, review, approval and build (steps 2 to 4) | pending |
| M2 slice 2, registration and logout: module design, review, approval and build (steps 2 to 4) | pending |
| M2 slice 3, password-guessing lockout: module design, review, approval and build (steps 2 to 4) | pending |
| M2 slice 4, profile page and 7-day login expiry: module design, review, approval and build (steps 2 to 4) | pending |
| Milestone 2 steps 5 to 7: climb, review and sign-off | pending |
