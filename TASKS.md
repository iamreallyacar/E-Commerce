# Tasks

## STATUS

Current layer: milestone 1, the walking skeleton, at step 3, waiting for the owner's approval of the module design and tasks. The top three layers have passed their gates, and the owner agreed MILESTONES on 2026-11-27.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00, and again 2026-11-26 after SYS-45 covered the confirmation while Stripe is down |
| Architecture | 2026-11-26 |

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
- Walking skeleton project setup: the Next.js app with strict TypeScript, the first file in MODULES/ for each component, the trace check script, VERIFICATION TOOLS in [CLAUDE.md](CLAUDE.md) and TESTING.md, DEVELOPER SETUP and the demo address and accounts in GUIDE.md, and a GitHub Actions run of lint, type-check, every test level and the trace check on every push and pull request.
- Order: staff catalogue tools come in milestone 3, before the cart, because the cart and checkout checks change prices and take products off sale (SYS-17, SYS-18, SYS-32). Milestone 2 adds the staff overview as an empty page, so the access checks of SYS-1 and SYS-2 can pass, and milestone 7 fills it.
- Moved time: checks that need a time, such as 30 minutes after paying or 04:00 Japan time, move the clock through Environment's test build, as COMPONENTS in [ARCHITECTURE.md](ARCHITECTURE.md#environment) allows.

## HANDOVER

2026-11-27: the owner agreed MILESTONES, and milestone 1 is under way on the milestone-1 branch.

- Next: the owner's approval of the module design in MODULES/ and the TASK LIST (step 3), then the integration test code, then building. CON-6, CON-12 and CON-14's cases talk to the real Stripe sandbox (see TESTING.md).
- Done: module design for all nine components, with three subagent reviews and their findings fixed. Going back up on 2026-11-27, approved by the owner: SYS-53 limits https-only to the live demo, the login cookie is Secure only on https, and Environment refuses a store address that isn't https except on localhost; PUBLIC_ADDRESS was added to the test settings.
- For milestone 3: staff product edits must not refuse the starting pictures' http://localhost addresses on a local run (SYS-40's https:// rule); check only the pictures a staff member changed, or go back up to SYS-40.
- Done: the integration test cases of step 1, one file per connection for CON-3 to CON-14 and CON-17 to CON-22, written as todo cases. CON-16 is left out, since the skeleton has no daily reset, and so are the end-of-hold cases, which come in milestone 6. CON-1 and CON-2 are covered by the system tests.
- Done: a setup task built the empty app with strict TypeScript, lint, the test tools and a local database, so the tests fail for the right reason. WebKit and Edge don't start on this machine, so they run only in CI (see TESTING.md). npm audit reports a ReDoS advisory in effect, used only by Prisma's command-line config loader, whose suggested fix downgrades Prisma to 6, so it is left for now.
- Done: the system tests of step 1 are written and fail for the expected reasons; SYS-53's waits for the first deploy. They fix some outside names that module design must use: the setup command `npm run setup`, the settings DATABASE_URL, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and PUBLIC_ADDRESS, which module design added for Stripe's return addresses and the starting pictures, the notice endpoint /api/stripe/notices, the page labels in tests/support/store-pages.ts and the starting data in tests/support/starting-data.ts.
- For module design: Stripe's payment page offered to show the price in another currency (Adaptive Pricing), which Payments should turn off so customers pay in yen. Milestone 1 completes no acceptance criterion, so it has no acceptance tests.

Hosting is Vercel's free Hobby plan with the database on Neon's free plan, both in Singapore (see Hosting in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#hosting)). The owner has accounts on both and no projects yet; the walking skeleton creates the real ones, and the owner deletes or creates projects on the websites when the Vercel CLI asks for a person's approval.

The Stripe account is a sandbox (test mode only) named Hoshizora Camp Supply and set to Japan. Its test secret key is kept as STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo, and copied into the project's .env, which git ignores. The Stripe CLI v1.55.15 is in /usr/local/bin and logged in to that sandbox; the system tests start it to forward notices and to get the webhook signing secret.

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
| M1 tests: integration test code for Accounts, Catalogue, Stock and Cart (CON-3, CON-4, CON-5, CON-7 to CON-10, CON-13), failing as expected | to do |
| M1 tests: integration test code for Orders and Payments (CON-6, CON-11, CON-12, CON-14), failing as expected | to do |
| M1 tests: integration test code for Demo and Environment (CON-17 to CON-22), failing as expected | to do |
| Milestone 1 step 3: task list, and the owner's approval of the module design and tasks | waiting for approval |
| M1 build: Environment settings and their checks at build and start | to do |
| M1 build: Environment database client, transactions and clock | to do |
| M1 build: the Prisma schema folder and the first migration with every component's tables | to do |
| M1 build: Accounts email shape, passwords and loginEnd | to do |
| M1 build: Accounts logIn, accountForToken, customerContact and starting accounts | to do |
| M1 build: Stock countAvailable, availability with locking, holds and starting stock | to do |
| M1 build: Catalogue product list, product page, cart products and starting catalogue | to do |
| M1 build: Cart checkCart | to do |
| M1 build: Cart add, show, read for paying, empty and starting carts | to do |
| M1 build: Payments sessionExpiry and verifyNotice | to do |
| M1 build: Payments openPaymentPage and readPaymentPageState | to do |
| M1 build: Orders order numbers and statusMessage | to do |
| M1 build: Orders startPaying | to do |
| M1 build: Orders acceptPaymentNotice, orderForCustomer and starting orders | to do |
| M1 build: Demo starting data with the mug picture in public/pictures | to do |
| M1 build: Demo reset, the setup command with tsx, and GUIDE.md's setup step | to do |
| M1 build: Pages who is asking and login cookie | to do |
| M1 build: Pages address entry and prefectures | to do |
| M1 build: Pages showing | to do |
| M1 build: Pages product list and product page | to do |
| M1 build: Pages login | to do |
| M1 build: Pages cart | to do |
| M1 build: Pages address and review steps | to do |
| M1 build: Pages confirmation | to do |
| M1 build: Pages notice endpoint | to do |
| M1 build: trace check script | to do |
| M1 build: GitHub Actions CI running every check | to do |
| M1 build: first deploy to Vercel and Neon, the direct database address, and GUIDE.md's demo address and accounts | to do |
| Milestone 1 steps 5 to 7: climb, review and sign-off | to do |
