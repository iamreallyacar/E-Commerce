# Environment

Module design for the Environment component in [ARCHITECTURE.md](../ARCHITECTURE.md#environment): the store's settings, its database client and transactions, and its clock. Written in milestone 1; the movable test clock comes in milestone 2 and the Stripe API address setting in milestone 5.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| settings | src/environment/settings.ts | Reads and checks every setting |
| database | src/environment/database.ts | The one database client, and transactions |
| clock | src/environment/clock.ts | The current time |
| settings check at start | src/instrumentation.ts | Stops a starting copy of the store with wrong settings |
| schema setup | prisma/schema/environment.prisma | The Prisma datasource and generator |

Every other component imports Environment only through src/environment/index.ts. The settings check at build is a call to readSettings in next.config.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
interface Settings {
  databaseUrl: string;          // DATABASE_URL
  stripeSecretKey: string;      // STRIPE_SECRET_KEY
  stripeWebhookSecret: string;  // STRIPE_WEBHOOK_SECRET
  publicAddress: string;        // PUBLIC_ADDRESS, without a trailing slash
}

class SettingsError extends Error {
  readonly settingNames: string[]; // every wrong or missing setting, named in the message
}

function readSettings(source?: Record<string, string | undefined>): Settings; // source defaults to process.env
function settings(): Settings; // readSettings once, then the same object

type DatabaseClient = Prisma.TransactionClient; // the client or an open transaction
function database(): PrismaClient;
function disconnectDatabase(): Promise<void>; // for commands, such as setup, that must end
function inTransaction<T>(work: (transaction: DatabaseClient) => Promise<T>, options: { timeLimitMs: number }): Promise<T>;

function now(): Date;
```

## DATA

Environment owns no tables. It owns the Prisma schema's datasource and generator, and the folder prisma/schema/, in which each component keeps its own tables in its own file, named after the component; prisma.config.ts names that folder as the schema and prisma/migrations as the migrations. Milestone 1 slice 1 adds no tables, so it has no migration; the first comes with the first tables, in slice 2. prisma migrate deploy with no migrations ends with exit code 0, so the build and the setup command run it from the start.

## BEHAVIOR

- readSettings checks every setting before throwing, so one message names every wrong one. Each rule and its message:
  - DATABASE_URL: present and starting postgresql:// or postgres://.
  - STRIPE_SECRET_KEY: present and starting sk_test_. A key starting sk_live_ or rk_live_ gets the message "STRIPE_SECRET_KEY is a live-mode key; the store takes test payments only (SYS-50)".
  - STRIPE_WEBHOOK_SECRET: present and starting whsec_.
  - PUBLIC_ADDRESS: the store's own address, used for Stripe's return addresses and the starting pictures. It must be an https:// address, or an http:// address whose host, parsed with URL, is exactly localhost, for local runs and system tests.
- At build, next.config.ts, written in its function form, calls readSettings only in the production build phase, so a SettingsError fails the build with its message (SYS-46) while lint, type-check and the dev server, which also load the config, need no settings. The build script is `next build && prisma migrate deploy`, so a failed settings check stops the build before any migration, and npm run build migrates the database DATABASE_URL names, which GUIDE.md says.
- At start, register in src/instrumentation.ts calls readSettings in the Node.js runtime; on a SettingsError it writes the message to the error output and ends the process with exit code 1, since Next.js would otherwise log the error and keep serving.
- database creates one PrismaClient with the @prisma/adapter-pg adapter on DATABASE_URL, the first time it is asked, and keeps it for the life of the copy. On Vercel DATABASE_URL is Neon's pooled address; the direct address migrations need there is added to the settings in the first deploy task. disconnectDatabase closes the client, so a command's process can end.
- inTransaction runs work in one interactive transaction with the given time limit as both Prisma's timeout and maxWait, commits when work resolves and rolls back when it throws, passing the error on. There is no default time limit: the component that opens the transaction decides it (Design rules in ARCHITECTURE.md).
- now returns the system time.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| settings | Right settings are returned as Settings |
| settings | A missing STRIPE_SECRET_KEY throws a SettingsError naming it |
| settings | A live-mode key throws a SettingsError naming STRIPE_SECRET_KEY and saying it is live-mode |
| settings | A missing STRIPE_WEBHOOK_SECRET and a wrong DATABASE_URL are both named in one SettingsError |
| settings | PUBLIC_ADDRESS accepts https://store.example and http://localhost:3100, refuses http://store.example, http://localhost.evil.example, http://localhost@evil.example and http://127.0.0.1, names a missing one, and drops a trailing slash |

The database and the start check are covered by the CON-22 integration tests and the SYS-46 system tests, not by unit tests.
