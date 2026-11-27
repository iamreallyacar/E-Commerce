# Testing

How each test level from WORKFLOW in [CLAUDE.md](CLAUDE.md) is written and run. The commands are in VERIFICATION TOOLS there.

## LEVELS

| Level | Checks | Tool | Lives in | Named with |
| --- | --- | --- | --- | --- |
| Unit | One module's behavior, as listed in `MODULES/<component>.md` | Vitest | Next to the module, as `<module>.test.ts` under `src/` | The module and behavior |
| Integration | One connection's contract (CON IDs) | Vitest, against the real test database | `tests/integration/` | The CON ID |
| System | One SYS item, from outside the store only | Playwright | `tests/system/` | The SYS ID |
| Acceptance | One acceptance criterion | Playwright | `tests/acceptance/` | The criterion ID, such as REQ-3.2 |

## WRITING INTEGRATION TESTS

- In step 1 of a milestone, integration tests are written as named cases with no code: the CON ID, the setup and the expected result, taken from the connection's contract in [ARCHITECTURE.md](ARCHITECTURE.md#connections). The signatures they call are decided in module design, in step 2, so their code is filled in right after module design and before building starts. This keeps each test tied to the contract rather than to the code that happens to be written.
- Integration test files run one at a time, because they share the test database.

## BROWSERS

- System and acceptance tests run each browser of SYS-51 at both screen sizes of SYS-48, as one Playwright project per browser and size, such as chromium-phone.
- E2E_BROWSERS names the browsers to run, separated by commas, from chromium, firefox, webkit and msedge. It defaults to chromium,firefox, because WebKit and Edge need Ubuntu's libraries and don't start on every Linux. CI names all four.
- E2E_BASE_URL is the address the tests open. It defaults to http://localhost:3000.

## KNOWN GAPS

- WebKit, Safari's engine, and Edge are tested only in CI unless the machine running the tests is Ubuntu.
