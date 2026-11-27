# Tasks

## STATUS

Current layer: milestone 1, the walking skeleton, being split into slices; the module designs in MODULES/ are drafts that each slice checks, reviews and brings for approval. The top three layers have passed their gates, and the owner agreed MILESTONES on 2026-11-27.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00, again 2026-11-26 after SYS-45 covered the confirmation while Stripe is down, and again 2026-11-27 after SYS-46 and SYS-53 limited https:// to the live demo |
| Architecture | 2026-11-26, passed again 2026-11-27 after the https:// changes of SYS-46 and SYS-53, the Secure login cookie and PUBLIC_ADDRESS |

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

2026-11-27. The workflow fixes in item 1 are in CLAUDE.md, and milestone 1 is split into five slices in TASK LIST. The next session starts slice 1 at step 2:

1. Check the draft module design of Environment and of Demo's reset and setup command against milestone step 2, including every call against its callee's signature and every outside name against tests/support, and trim MODULES/demo.md so its reset has no component parts yet (see the low findings in item 2).
2. Have it reviewed following Reviews in CLAUDE.md, then fill in CON-22's integration test code, confirm it fails, and declare it expected to fail.
3. Break slice 1 into tasks and bring the module design, the review findings and the tasks to the owner for approval (step 3).

1. Workflow fixes, done 2026-11-27: Reviews with a stopping rule, Slices for milestone steps 2 to 4, the checks before a module design review, and one proposal when going back up, in CLAUDE.md, with TESTING.md's integration test timing matched to slices.
    - Settled with the owner: tests written ahead of their code are declared expected to fail until their slice builds them (EXPECTED FAILURES in TESTING.md), so CI stays green on milestone branches.
    - Low findings from the review: Going back up and Test changes in GUIDELINES both ask for the owner's agreement before a test changes, so one test change is agreed twice; step 1's "confirm they fail" can't apply to integration cases that have no code yet, which TESTING.md fills in after the slice's module design.
2. Current phase and pending fixes. Milestone 1 is on the milestone-1 branch. Its module design for all nine components is in MODULES/ as drafts written in one pass before the slices existed; each slice's step 2 checks and reviews only the parts that slice uses, extending or trimming them, and brings them for approval with its tasks. The step 1 system tests are declared expected to fail, each naming the slice that builds it.
    - Done 2026-11-27, approved as one back-up proposal: SYS-46 refuses a store address that isn't https://, other than exactly localhost, and its system test has that case, failing as expected; "a copy run locally, for development, tests or CI" replaces "the owner's own machine" in SYS-53, CON-1 and the connections intro; Environment, CON-22 and the "Starting the store" walkthrough trace to SYS-53.
    - Done 2026-11-27 with the owner's approval: SYS-53 now asks that on the live demo the browser is told to send the login back only over https://, which the Logins rule's Secure cookie serves. Its live test checks that every cookie the store set at login is Secure, and waits for the first deploy.
    - Low findings from the gate review: SYS-46 has no check that http://localhost still starts, though every local system test starts on it; SYS-53's check could point to SYS-46 for the refusal at start; SYS-46's check tries only http://store.example, while Environment's unit test covers 127.0.0.1 and look-alike hosts; the connections intro restates the localhost exception instead of pointing to SYS-46; SYS-53's cookie check says every cookie while the Logins rule speaks of the login cookie, which holds because logging in clears the visitor's cart cookie.
    - Low finding from the slice review: slice 1 ends in the settings checks, the setup command and a green CI run rather than a page, which is still something that runs and can be checked; slice 4 has no live redeploy of its own, since slice 5's covers it; MODULES/demo.md says Demo owns no tables in milestone 1 and lists every component's part of the reset, which slice 1's step 2 trims to fit the slices; MODULES/environment.md doesn't yet say what reads the direct database address for migrations, which slice 2's step 2 settles.
    - Left as is: SYS-53 serves REQ-5.1 only loosely, but passes as a constraint with its reason.
    - Changed today with the owner's approval: SYS-53 limits https-only to the live demo; the login cookie is Secure only on https; Environment refuses a store address that isn't https except on localhost; PUBLIC_ADDRESS is a new setting in the test settings, .env.example and GUIDE.md. Their system design and architecture gates passed again on 2026-11-27.
    - Tests: the system tests for SYS-29, SYS-46, SYS-50 and SYS-53 fail as expected, and SYS-53's waits for the first deploy. The integration cases in tests/integration are todo cases with no code; CON-6, CON-12 and CON-14 call the real Stripe sandbox (see TESTING.md). Milestone 1 completes no acceptance criterion, so it has no acceptance tests.
    - For milestone 3: staff product edits must not refuse the starting pictures' http://localhost addresses on a local run (SYS-40's https:// rule). Either check only the pictures a staff member changed, or go back up to SYS-40.
    - Known: WebKit and Edge don't start on this machine, so they run only in CI. npm audit reports a ReDoS advisory in effect, used only by Prisma's config loader; its fix downgrades Prisma to 6, so it is left.
    - Hosting: Vercel's free Hobby plan with the database on Neon's free plan, both in Singapore (see Hosting in [ARCHITECTURE.md](ARCHITECTURE.md#hosting)). The owner has accounts on both and no projects yet; the first deploy task creates them, and the owner approves on the websites when the Vercel CLI asks.
    - Stripe: a test-mode sandbox named Hoshizora Camp Supply, set to Japan. Its test secret key is STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo, copied into the project's .env, which git ignores. The Stripe CLI v1.55.15 in /usr/local/bin is logged in to it; system tests start it to forward notices and get the webhook signing secret.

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
| M1 slice 1, settings, database, setup and CI: check and review the draft module design for Environment and Demo's reset and setup command (step 2) | to do |
| M1 slice 1: integration test code for CON-22, with tests/support/integration-settings.ts, tests/support/integration-database.ts and their wiring in vitest.config.ts, failing as expected and marked | to do |
| M1 slice 1: tasks, and the owner's approval of the module design and tasks (step 3) | to do |
| M1 slice 1 build: Environment settings and their checks at build and start | to do |
| M1 slice 1 build: the Prisma schema folder, prisma generate in the scripts, src/generated/ ignored by lint, and prisma.config.ts reading DATABASE_URL without throwing | to do |
| M1 slice 1 build: Environment database client, transactions and clock | to do |
| M1 slice 1 build: Demo reset with no component parts yet, the setup command with tsx, and GUIDE.md's setup step; each later slice's starting-data task adds its component's part of the reset over its connection (CON-17 to CON-21) | to do |
| M1 slice 1 build: trace check script | to do |
| M1 slice 1 build: GitHub Actions CI running every check, with a PostgreSQL service and its hcs_test and hcs_system databases, the Stripe CLI, a run of npm run setup, and the STRIPE_SECRET_KEY repository secret the owner adds | to do |
| M1 slice 2, product list and product page: check and review the draft module design for Catalogue, Stock's available count, Demo's starting catalogue and stock, and Pages' showing, product list and product page, with every viewer treated as a visitor until slice 3 (step 2) | to do |
| M1 slice 2: integration test code for CON-4, CON-7, CON-18 and CON-19, failing as expected and marked | to do |
| M1 slice 2: tasks, and the owner's approval of the module design and tasks (step 3) | to do |
| M1 slice 2 build: Stock countAvailable and starting stock, with its tables and the first migration | to do |
| M1 slice 2 build: Catalogue product list, product page and starting catalogue, with its tables | to do |
| M1 slice 2 build: Demo starting data with the mug picture in public/pictures | to do |
| M1 slice 2 build: Pages showing | to do |
| M1 slice 2 build: Pages product list and product page | to do |
| M1 slice 2 build: first deploy to Vercel and Neon: create the Neon database and the Vercel project first so its vercel.app address is known, register a Stripe notice endpoint for that address, set every setting including PUBLIC_ADDRESS, STRIPE_WEBHOOK_SECRET from that endpoint and the direct database address, then deploy, run setup on the live database, and add GUIDE.md's demo address, and remove the SYS-53 redirect test's mark after its live run | to do |
| M1 slice 3, login: check and review the draft module design for Accounts' login, Demo's starting accounts, and Pages' who is asking, login cookie and login (step 2) | to do |
| M1 slice 3: integration test code for CON-3 and CON-17, failing as expected and marked | to do |
| M1 slice 3: tasks, and the owner's approval of the module design and tasks (step 3) | to do |
| M1 slice 3 build: Accounts email shape, passwords and loginEnd, with its tables | to do |
| M1 slice 3 build: Accounts logIn, accountForToken and starting accounts | to do |
| M1 slice 3 build: Pages who is asking and login cookie | to do |
| M1 slice 3 build: Pages login, without handing over the visitor's cart, which slice 4 adds | to do |
| M1 slice 3 build: redeploy, run setup on the live database, add GUIDE.md's demo accounts, and remove the SYS-53 cookie test's mark after its live run | to do |
| M1 slice 4, cart: check and review the draft module design for Cart, Catalogue's cart products, Stock's availability with locking, Demo's starting carts, and Pages' cart (step 2) | to do |
| M1 slice 4: integration test code for CON-5, CON-8, CON-9 and CON-20, failing as expected and marked | to do |
| M1 slice 4: tasks, and the owner's approval of the module design and tasks (step 3) | to do |
| M1 slice 4 build: Stock availability with locking | to do |
| M1 slice 4 build: Catalogue cart products | to do |
| M1 slice 4 build: Cart checkCart, with its tables | to do |
| M1 slice 4 build: Cart add, show and starting carts | to do |
| M1 slice 4 build: Pages cart, and handing the visitor's cart over at login | to do |
| M1 slice 5, paying, the notice and the confirmation: check and review the draft module design for Payments, Orders, Stock's holds, Accounts' customerContact, Cart's read for paying and empty, Demo's starting orders, and Pages' address, review, confirmation and notice endpoint (step 2) | to do |
| M1 slice 5: integration test code for CON-6, CON-10 to CON-14 and CON-21, failing as expected and marked | to do |
| M1 slice 5: tasks, and the owner's approval of the module design and tasks (step 3) | to do |
| M1 slice 5 build: Stock holds | to do |
| M1 slice 5 build: Accounts customerContact | to do |
| M1 slice 5 build: Cart read for paying and empty | to do |
| M1 slice 5 build: Payments sessionExpiry and verifyNotice | to do |
| M1 slice 5 build: Payments openPaymentPage and readPaymentPageState | to do |
| M1 slice 5 build: Orders order numbers and statusMessage, with its tables | to do |
| M1 slice 5 build: Orders startPaying | to do |
| M1 slice 5 build: Orders acceptPaymentNotice, orderForCustomer and starting orders | to do |
| M1 slice 5 build: Pages address entry and prefectures | to do |
| M1 slice 5 build: Pages address and review steps | to do |
| M1 slice 5 build: Pages confirmation | to do |
| M1 slice 5 build: Pages notice endpoint | to do |
| M1 slice 5 build: redeploy, run setup on the live database, and pay with the test card on the live demo, checking that Stripe's notice reaches the registered endpoint and marks the order Paid | to do |
| Milestone 1 steps 5 to 7: climb, review and sign-off | to do |
