# Testing

How each test level from [.agents/rules/workflow.md](.agents/rules/workflow.md) is written and run. The commands are in VERIFICATION TOOLS in [AGENTS.md](AGENTS.md).

## LEVELS

| Level | Checks | Tool | Lives in | Named with |
| --- | --- | --- | --- | --- |
| Unit | One module's behavior, as listed in `MODULES/<component>.md` | Vitest | Next to the module, as `<module>.test.ts` under `src/` | The module and behavior |
| Integration | One connection's contract (CON IDs) | Vitest, against the real test database | `tests/integration/` | The CON ID |
| System | One SYS item, from outside the store only | Playwright | `tests/system/` | The SYS ID |
| Acceptance | One acceptance criterion | Playwright | `tests/acceptance/` | The criterion ID, such as REQ-3.2 |

## RUNNING SYSTEM TESTS

- Without E2E_BASE_URL, Playwright builds and starts the store on port 3100 with the system test settings in `tests/support/system-settings.ts`, and starts the Stripe CLI to forward Stripe's notices to it. The store uses its own database, hcs_system, which SYSTEM_TEST_DATABASE_URL can change, and the Stripe test key from STRIPE_SECRET_KEY in the environment or in .env.
- Each test that needs the starting data runs the owner's setup command first, with `setUpStore` in `tests/support/store-setup.ts`.
- Tests in files ending `.command.spec.ts` run the store's own commands, such as its build, with no browser, in the commands project. Builds run in a copy of the project made by `copyOfProject`, so they never replace the build the store under test is serving and never read .env.
- Tests in files ending `.live.spec.ts` need the deployed store, such as SYS-53's https redirect, which Vercel provides. They run only with E2E_BASE_URL set to the store's https:// address, and then only they run.
- Payment tests pay on Stripe's real test-mode payment page, with the helpers in `tests/support/stripe-payment-page.ts`.

## TRACE CHECK

- `npm run trace` runs `scripts/trace-check.ts`, which follows the links [.agents/rules/workflow.md](.agents/rules/workflow.md) describes. It counts a test as naming its item when a system or acceptance test's title holds the SYS or criterion ID, an integration test file's describe title holds the CON ID, and a unit test's describe title is a module listed in the MODULES table of `MODULES/<component>.md`, where the component is the folder under `src/`, except that `src/app/` and `src/pages-support/` both belong to Pages, since Next.js reserves `src/app/` and would read a `src/pages/` folder as routes. Items with no tests yet are shown in the coverage table, not reported as problems, since later milestones write them.
- The trace check's own tests are in `scripts/` and run with the unit tests; they check the tooling, so they name no store module.

## SHARED TEST VALUES

- The labels and buttons of the store's pages that tests use are in `tests/support/store-pages.ts`, and the parts of the starting data they rely on are in `tests/support/starting-data.ts`, so each is changed in one place.

## WRITING INTEGRATION TESTS

- In step 1 of a milestone, integration tests are written as named cases with no code: the CON ID, the setup and the expected result, taken from the connection's contract in [ARCHITECTURE.md](ARCHITECTURE.md#connections). The signatures they call are decided in module design, in step 2, one slice at a time. A case's code is written test-first in the build task that builds the last part of the store the case needs, such as the second side of a connection between two components: the task adds the module with its designed signatures and bodies that throw, writes the case's code, confirms it fails on its expected result rather than on a missing import, then builds the module until it passes, in one commit. Since the cases come from the contract in step 1 and the signatures from step 2, each test stays tied to the contract rather than to the code that happens to be written.
- Integration cases with no code yet are todo cases. A case's code lands with the code that makes it pass, so integration tests are never marked as expected to fail.
- Integration test files run one at a time, because they share the test database.
- Integration tests use the hcs_test database, which INTEGRATION_TEST_DATABASE_URL can change, and take STRIPE_SECRET_KEY from the environment or .env, like system tests. `tests/support/integration-settings.ts`, the integration project's setup file in vitest.config.ts, sets the store's settings before any test imports the store's code: DATABASE_URL to that database, PUBLIC_ADDRESS to http://localhost:3100 and STRIPE_WEBHOOK_SECRET to a fixed whsec_ value of its own. `tests/support/integration-database.ts`, the project's global setup, runs prisma migrate deploy once before the run, giving the command DATABASE_URL set to that database in its own environment, since the setup file doesn't reach it, and fails the run with Prisma's output, which names the database, when that fails. Locally, hcs_test and hcs_system are made by docker/create-test-database.sql the first time the database in compose.yaml starts (DEVELOPER SETUP in GUIDE.md); in CI, by the CI run. The cases of CON-6, CON-12 and CON-14 call the real Stripe sandbox until the Stripe stand-in arrives in milestone 5; notices are signed in the test with a webhook secret the test sets.
- A case may check what reached Stripe by reading it with the Stripe package, and may put rows in place through Environment's database client when the code has no other way yet, such as an order before a reset (CON-21).

## EXPECTED FAILURES

- A system or acceptance test written before the code it checks is marked as expected to fail, by declaring it with Playwright's `test.fail(title, details, body)` in place of `test`, with the reason in an annotation. The reason names the slice that builds it. Declaring the test this way also covers a hook that fails first, such as a setup step that doesn't exist yet. A marked test that fails counts as passing, so CI stays green, and a marked test that passes counts as failing, so the mark can't be forgotten once its code exists. Playwright counts a test that runs out of time as unexpected even when it is marked, so every action and page load has a 15-second limit in playwright.config.ts, which makes a step waiting for a page not built yet fail with an error first.
- The task that makes a marked test pass removes the mark, turning `test.fail` back into `test`, in the same commit (step 4 of the milestone loop in `.agents/rules/workflow.md`).

## BROWSERS

- System and acceptance tests run each browser of SYS-51 at both screen sizes of SYS-48, as one Playwright project per browser and size, such as chromium-phone.
- E2E_BROWSERS names the browsers to run, separated by commas, from chromium, firefox, webkit and msedge. It defaults to chromium,firefox, because WebKit and Edge need Ubuntu's libraries and don't start on every Linux. CI names all four.
- E2E_BASE_URL is the address of a deployed store to test (see RUNNING SYSTEM TESTS).

## KNOWN GAPS

- WebKit, Safari's engine, and Edge are tested only in CI unless the machine running the tests is Ubuntu.
- Live tests run only by hand against the deployed store, not in CI, since CI runs before Vercel deploys.
