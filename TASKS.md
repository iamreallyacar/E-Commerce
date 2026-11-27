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

2026-11-27. The next session first settles the workflow fixes in item 1, then decides how to finish the open work in item 2.

1. Workflow findings. Three subagent reviews of milestone 1's module design found 15, then about 20, then 9 problems. The worst finding in each round dropped from high to medium, so the design is settling, but the rounds show four causes:
    - Too much at once: milestone 1 touches all nine components, and all nine module designs were written in one pass, so each review had a large surface and each fix touched several files.
    - A rushed first draft: the files weren't checked against their callers' signatures or against tests/support before the first review.
    - Fixes that ripple upward: adding PUBLIC_ADDRESS led to changes in SYS-53, the Logins rule, Environment, then SYS-46 and SYS-40, each needing its own check that found the next gap. Partly expected, since the walking skeleton is meant to send work back up.
    - No stopping rule: a review asked to find problems always finds some, so another full round mostly finds more low findings.
   Proposed fixes, not yet agreed or written into CLAUDE.md:
    - Do milestone steps 2 to 4 in slices that each run through only the components they need, with a small review per slice. For milestone 1: settings, database, setup and CI; product list and product page; login; cart; paying, the notice and the confirmation.
    - Stopping rule: fix every high and medium finding, record the low ones in HANDOVER, and re-review only what changed.
    - Before any review, check every call between components against the callee's signature and every outside name against tests/support.
    - When going back up, gather every change the fix causes before presenting, so the owner approves once.
2. Current phase and pending fixes. Milestone 1 is on the milestone-1 branch, at step 3: module design for all nine components is in MODULES/ and the task list is in TASK LIST, neither approved yet.
    - Open, system design: SYS-46 should list a store address that isn't https://, except on localhost, as a reason the store won't start, with a check: starting with PUBLIC_ADDRESS http://store.example stops the store and names PUBLIC_ADDRESS. The SYS-46 system test then gets that case. Until then ARCHITECTURE.md adds behavior SYSTEM.md doesn't have.
    - Open, wording: SYS-53, CON-1 and the connections intro in ARCHITECTURE.md say "the owner's own machine", but system tests also run on CI. Proposed: "a copy run locally, for development, tests or CI".
    - Open, architecture: Environment's Implements in ARCHITECTURE.md should name SYS-53.
    - Left as is: SYS-53 serves REQ-5.1 only loosely, but passes as a constraint with its reason.
    - After those: present the system design and architecture gates again for today's changes, then the module design and task list for step 3.
    - Changed today with the owner's approval: SYS-53 limits https-only to the live demo; the login cookie is Secure only on https; Environment refuses a store address that isn't https except on localhost; PUBLIC_ADDRESS is a new setting in the test settings, .env.example and GUIDE.md. The system design and architecture gates for these haven't been presented yet.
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
