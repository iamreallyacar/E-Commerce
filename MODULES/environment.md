# Environment

Module design for the Environment component in [ARCHITECTURE.md](../ARCHITECTURE.md#environment): the store's settings, its database client and transactions, and its clock. Written in milestone 1 slice 1; the movable test clock comes in milestone 2 and the Stripe API address setting in milestone 5.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| settings | src/environment/settings.ts | Reads and checks every setting |
| database | src/environment/database.ts | The one database client, and transactions |
| clock | src/environment/clock.ts | The current time |
| settings check at start | src/instrumentation.ts | Stops a starting copy of the store with wrong settings |
| settings check at build | src/environment/build-settings-check.ts | Fails a build with wrong settings, before next build |
| schema setup | prisma/schema/environment.prisma | The Prisma datasource and generator |

Every other component imports Environment only through src/environment/index.ts. The two settings checks import settings.ts directly, so they don't load the Prisma client index.ts pulls in.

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
function stopOnWrongSettings(): void; // the checks at build and start: on a SettingsError, writes its message to the error output and ends the process with exit code 1

type DatabaseClient = Prisma.TransactionClient; // the client or an open transaction
function database(): PrismaClient;
function disconnectDatabase(): Promise<void>; // for commands, such as setup, that must end
function inTransaction<T>(work: (transaction: DatabaseClient) => Promise<T>, options: { timeLimitMs: number }): Promise<T>;

function now(): Date;
```

PrismaClient and Prisma come from the generated client, @/generated/prisma/client, not from @prisma/client. readSettings and stopOnWrongSettings are exported from settings.ts for the two settings checks and the unit tests, and not through index.ts; disconnectDatabase serves only Demo's setup command. Both stay inside what CON-22 carries: a setting, the database and the time.

## DATA

Environment owns no tables. It owns the Prisma schema's datasource and generator, in prisma/schema/environment.prisma, whose generator writes the client to src/generated/prisma, and the folder prisma/schema/, in which each component keeps its own tables in its own file, named after the component. prisma.config.ts names that folder as the schema and prisma/migrations as the migrations, and the old prisma/schema.prisma goes. Milestone 1 slice 1 adds no tables, so it has no migration; the first comes with the first tables, in slice 2. prisma migrate deploy with no migrations ends with exit code 0, as checked on 2026-11-27, so the build and the setup command run it from the start. Each migration is made with prisma migrate dev --create-only and then wrapped in BEGIN; and COMMIT; by hand before it is applied, since Prisma doesn't run a migration in a transaction and a failed one would otherwise leave its first statements in place (Deploying in Hosting in [ARCHITECTURE.md](../ARCHITECTURE.md#hosting)).

## BEHAVIOR

- readSettings checks every setting before throwing, so one message names every wrong one, one line each. A setting that is unset or the empty string is missing, with the line "NAME is missing". Each rule:
  - DATABASE_URL: starts postgresql:// or postgres://, else "DATABASE_URL must start with postgresql:// or postgres://".
  - STRIPE_SECRET_KEY: starts sk_test_. A key starting sk_live_ or rk_live_ gets "STRIPE_SECRET_KEY is a live-mode key; the store takes test payments only (SYS-50)"; any other gets "STRIPE_SECRET_KEY must be a test-mode secret key, starting sk_test_".
  - STRIPE_WEBHOOK_SECRET: starts whsec_, else "STRIPE_WEBHOOK_SECRET must start with whsec_".
  - PUBLIC_ADDRESS: the store's own address, used for Stripe's return addresses and the starting pictures. Parsed with URL, it must be https://, or http:// with the host exactly localhost, with or without a port, for local runs and system tests (SYS-46), and have no user name, password, path other than /, query or fragment, else "PUBLIC_ADDRESS must be the store's https:// address, or http://localhost on a local copy".
- settings, unit tests aside, is the only caller of readSettings at run time; database reads databaseUrl through it, so the first use of the database, such as the setup command's reset, checks all four settings and stops with the SettingsError if any is wrong.
- At build, npm run build runs build-settings-check.ts with tsx before next build, and it calls stopOnWrongSettings, so wrong settings fail the build with their message before anything is built or migrated (SYS-46). The check can't be in next.config.ts, because next typegen, run by type-check, loads that file in the production build phase too, without settings, as found on 2026-11-27.
- At start, register in src/instrumentation.ts imports settings.ts and calls stopOnWrongSettings only when NEXT_RUNTIME is nodejs, since Next.js would otherwise log the error and keep serving. This runs under next dev as well as next start, so the dev server needs right settings in .env, as DEVELOPER SETUP in GUIDE.md asks.
- The scripts in package.json run prisma generate wherever the generated client is needed and may be missing: build is `prisma generate && tsx --env-file-if-exists=.env src/environment/build-settings-check.ts && next build && prisma migrate deploy`, typecheck starts with prisma generate, and postinstall runs it, for lint and the tests. eslint.config.mjs ignores src/generated/, since generated code isn't held to the project's lint rules. The build generates its own client because the copies the system tests build in hold only the files git knows, and src/generated is ignored. A failed settings check stops the build before any migration, and npm run build migrates the database DATABASE_URL names, which GUIDE.md says.
- prisma.config.ts reads DATABASE_URL with process.env rather than Prisma's env, which throws when the setting is missing, so prisma generate works without settings; commands that need the database, such as migrate deploy, then fail with Prisma's own message naming the missing address.
- database creates one PrismaClient with new PrismaPg({ connectionString: settings().databaseUrl }) from @prisma/adapter-pg, the first time it is asked, and keeps it on globalThis for the life of the copy, so a next dev reload doesn't open a new pool each time. On Vercel DATABASE_URL is Neon's pooled address, which the store uses (Hosting in [ARCHITECTURE.md](../ARCHITECTURE.md#hosting)).
- Migrations use Neon's direct address, because prisma migrate takes a session lock, which the pooled connection doesn't keep. prisma.config.ts gives Prisma DIRECT_DATABASE_URL when it is set and not empty, and DATABASE_URL otherwise, a fallback documented in .env.example, since locally, in CI and in system tests the one database has no pooler. Only prisma.config.ts reads it, so it isn't in Settings and the store's checks don't look at it; npm run build and npm run setup both migrate through it. The first deploy sets it on Vercel before the first build, since that build runs the first migrations, and in the owner's settings for running setup on the live database. disconnectDatabase closes the client, so a command's process can end.
- inTransaction runs work in one interactive transaction with the given time limit as both Prisma's timeout and maxWait, commits when work resolves and rolls back when it throws, passing the error on. There is no default time limit: the component that opens the transaction decides it (Design rules in ARCHITECTURE.md).
- now returns the system time. Callers ask for it while handling a request or a command, never while a page is being prerendered, since Next.js's cacheComponents refuses the current time there.

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| settings | Right settings are returned as Settings, with both postgresql:// and postgres:// accepted |
| settings | A missing STRIPE_SECRET_KEY, and an empty one, throw a SettingsError naming it |
| settings | An sk_live_ and an rk_live_ key each throw a SettingsError naming STRIPE_SECRET_KEY and saying it is live-mode |
| settings | A missing STRIPE_WEBHOOK_SECRET and a wrong DATABASE_URL are both named in one SettingsError, and settingNames holds exactly those two |
| settings | PUBLIC_ADDRESS accepts https://store.example, http://localhost and http://localhost:3100, refuses http://store.example, http://localhost.evil.example, http://localhost@evil.example, http://127.0.0.1 and https://store.example/shop, names a missing one, and drops a trailing slash |

The database, transactions, including their time limit, and the clock are covered by the CON-22 integration tests, and the checks at build and start by the SYS-46 system tests, not by unit tests.
