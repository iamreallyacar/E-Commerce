# Accounts

Module design for the Accounts component in [ARCHITECTURE.md](../ARCHITECTURE.md#accounts): who people are and whether they are logged in. Written in milestone 1 for logging in and looking up a login; registration, logout, the lockout and the profile come in milestone 2. The From column says which slice of milestone 1 builds each part.

## MODULES

| Module | File | Job | From |
| --- | --- | --- | --- |
| logins | src/accounts/logins.ts | Logging in, and the account behind a login token | Slice 3 |
| passwords | src/accounts/passwords.ts | Hashing and checking passwords with argon2id, through @node-rs/argon2 | Slice 3 |
| customers | src/accounts/customers.ts | A customer's name and email for Orders | Slice 5 |
| starting accounts | src/accounts/starting-accounts.ts | Replacing every account with Demo's starting accounts | Slice 3 |
| email | src/accounts/email.ts | Making an email comparable, and checking its shape | Slice 3 |
| types | src/accounts/types.ts | Role, SavedAddress and AccountView, which logins and starting accounts both use | Slice 3 |
| schema | prisma/schema/accounts.prisma | Accounts' tables | Slice 3 |

The public functions are exported from src/accounts/index.ts (slice 5 adds customerContact and CustomerContactOutcome).

## PUBLIC FUNCTIONS AND TYPES

```ts
type Role = "customer" | "staff";

interface SavedAddress { postcode: string; prefecture: string; city: string; street: string; building: string | null }

interface AccountView { id: string; name: string; email: string; role: Role; savedAddress: SavedAddress | null }

type LogInOutcome =
  | { ok: true; account: AccountView; token: string; endsAt: Date }
  | { ok: false; refusal: "email-or-password-wrong" };

function logIn(email: string, password: string): Promise<LogInOutcome>;           // CON-3; gains the network address with the lockout in milestone 2
function accountForToken(token: string): Promise<AccountView | null>;              // CON-3; null is the refusal "token unknown or ended"

// Inside Accounts only: index.ts doesn't export them, and their unit tests import their modules.
function loginEnd(loggedInAt: Date): Date;                                         // logins.ts: 7 days later
function comparableEmail(email: string): string;                                   // email.ts
function isEmailShaped(comparable: string): boolean;                               // email.ts: SYS-40's email rule, on the comparable email
function hashPassword(password: string): Promise<string>;                          // passwords.ts
function isPasswordRight(password: string, passwordHash: string): Promise<boolean>; // passwords.ts

type CustomerContactOutcome = { ok: true; name: string; email: string } | { ok: false; refusal: "account-not-found" };
function customerContact(db: DatabaseClient, accountId: string): Promise<CustomerContactOutcome>; // CON-13

// Starting accounts keep the fixed ids Demo gives them.
interface StartingAccount { id: string; name: string; email: string; password: string; role: Role; savedAddress: SavedAddress | null }
function replaceWithStartingAccounts(transaction: DatabaseClient, accounts: StartingAccount[]): Promise<void>; // CON-17
```

## DATA

| Table | Columns | Notes |
| --- | --- | --- |
| account | id text primary key; name text; email text unique; password_hash text; role text, customer or staff; saved_postcode, saved_prefecture, saved_city, saved_street, saved_building text, all null when there is no saved address | email is stored in its comparable form |
| login | token_hash text primary key; account_id text references account, deleted with it; ends_at timestamptz | Only the SHA-256 of the token is kept, as lowercase hex, so a copy of the database can't be used to log in |

The Prisma models are Account and Login, mapped to these table and column names with @@map and @map. The migration, written in slice 3 and wrapped in BEGIN and COMMIT like Catalogue's and Stock's, adds two CHECK constraints Prisma can't express: role is customer or staff, and the saved address is either all four of saved_postcode, saved_prefecture, saved_city and saved_street set, with saved_building set or null, or all five null. No other component's table refers to these, and these refer to no other component's.

## BEHAVIOR

- comparableEmail removes white space at both ends with String.prototype.trim and lowers capitals with toLowerCase (SYS-2). isEmailShaped checks SYS-40's email rule on that: at most 254 characters, no white space, exactly one @, at least one character before it, and after it a domain containing a dot. logIn refuses an email that fails without reading the database, since its shape says nothing about which accounts exist.
- logIn finds the account by its comparable email through Environment's database(), outside any transaction, and checks the password with argon2id. An unknown email, a wrong password and a badly formed or empty email all give the one refusal "email-or-password-wrong". For an unknown email it still checks the password against a stand-in hash, made once per copy of the store by hashing a fixed text on first use and kept as a module-level promise, never at import, which would hash during the build, so the answer takes as long as for a known one.
- A successful login makes a token of 32 random bytes from node:crypto's randomBytes, as base64url, keeps its hash with an end from loginEnd, 7 days of 24 hours after now() from Environment, and returns the token and its end. The token itself is never stored. Ended logins stay in the table until logout, from milestone 2, or the next reset deletes them; accountForToken ignores them.
- accountForToken hashes the token it is given, whatever its length or characters, and returns the account when that hash is kept and its end is after now(), and null otherwise. It never returns the password hash: AccountView is built field by field from the row, never by spreading it.
- Passwords are hashed with @node-rs/argon2's hash and checked with its verify, with algorithm Argon2id, memoryCost 19456 (19 MiB), timeCost 2 and parallelism 1, OWASP's baseline, as the argon2id spike measured. Next.js already keeps @node-rs/argon2 out of its server bundles, in its default list of server external packages, so its native code loads as the spike found and next.config.ts needs no change.
- customerContact reads name and email for accountId via db.account.findUnique (never selecting passwordHash), returning { ok: true, name, email } or the refusal "account-not-found".
- replaceWithStartingAccounts deletes every login and every account, then creates the starting accounts with their fixed ids, their emails in comparable form and their passwords hashed, in the transaction it is given. Failed-login counts, which come in milestone 2, are kept (CON-17).

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| email | " Jo@Example.com " and "jo@example.com" become the same comparable email | Slice 3 |
| email | "jo@", "jo@example", "@example.com", "jo@@example.com", an empty email and one with a space inside fail the shape check; "jo@example.com" passes | Slice 3 |
| email | An email of 254 characters passes the shape check and one of 255 fails | Slice 3 |
| passwords | A hash checks true for its password and false for one differing only in its 128th character | Slice 3 |
| logins | loginEnd of a time is exactly 7 days after it | Slice 3 |

Finding accounts and tokens in the database is covered by the CON-3 and CON-17 integration tests from slice 3, and the CON-13 tests from slice 5. The logins unit test imports logins.ts, which imports Environment; that is safe without a database, since Environment connects only when database() is first called. The CON-3 cases start with Demo's resetToStartingData, which loads the demo customer, and check that logIn's answer holds no password or hash by looking for the demo customer's password and the stored hash in its JSON, and that its end is 7 days after the times taken just before and just after the call, within those bounds. Slice 3 adds three CON-3 cases to the four from step 1, for the email's capitals and spaces, a badly formed or unknown email, and an ended login, since the step 1 cases leave SYS-2's and SYS-3's rules in logIn and accountForToken unchecked until milestone 2's system tests. The ended-login case moves the stored end into the past through Environment's database client, since the movable clock comes in milestone 2. The CON-17 case logs in first, then runs resetToStartingData, and checks that the earlier token is unknown and the demo customer can log in again.
