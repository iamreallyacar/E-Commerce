# Accounts

Module design for the Accounts component in [ARCHITECTURE.md](../ARCHITECTURE.md#accounts): who people are and whether they are logged in. Written in milestone 1 for logging in and looking up a login; registration, logout, the lockout and the profile come in milestone 2.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| logins | src/accounts/logins.ts | Logging in, and the account behind a login token |
| passwords | src/accounts/passwords.ts | Hashing and checking passwords with argon2id |
| customers | src/accounts/customers.ts | A customer's name and email for Orders |
| starting accounts | src/accounts/starting-accounts.ts | Replacing every account with Demo's starting accounts |
| email | src/accounts/email.ts | Making an email comparable, and checking its shape |

The public functions are exported from src/accounts/index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
type Role = "customer" | "staff";

interface SavedAddress { postcode: string; prefecture: string; city: string; street: string; building: string | null }

interface AccountView { id: string; name: string; email: string; role: Role; savedAddress: SavedAddress | null }

type LogInOutcome =
  | { ok: true; account: AccountView; token: string; endsAt: Date }
  | { ok: false; refusal: "email-or-password-wrong" };

function logIn(email: string, password: string): Promise<LogInOutcome>;           // CON-3; gains the network address with the lockout in milestone 2
function loginEnd(loggedInAt: Date): Date;                                         // 7 days later; exported for its unit test
function isEmailShaped(email: string): boolean;                                    // SYS-40's email rule, on the comparable email
function accountForToken(token: string): Promise<AccountView | null>;              // CON-3; null is the refusal "token unknown or ended"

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
| login | token_hash text primary key; account_id text references account, deleted with it; ends_at timestamptz | Only the SHA-256 of the token is kept, so a copy of the database can't be used to log in |

## BEHAVIOR

- An email is made comparable by removing spaces at both ends and lowering its capitals (SYS-2). Its shape is checked with SYS-40's email rule; logIn refuses one that fails without reading the database.
- logIn finds the account by its comparable email and checks the password with argon2id. An unknown email, a wrong password and a badly formed or empty email all give the one refusal "email-or-password-wrong". For an unknown email it still checks the password against a fixed hash, so the answer takes as long as for a known one.
- A successful login makes a token of 32 random bytes as base64url, keeps its hash with an end from loginEnd, 7 days after now() from Environment, and returns the token and its end. The token itself is never stored.
- accountForToken returns the account when the token's hash is kept and its end is after now(), and null otherwise. It never returns the password hash.
- Passwords are hashed with argon2id at 19 MiB, 2 passes and 1 lane, OWASP's baseline, as the argon2id spike measured.
- customerContact returns the account's name and email, or the refusal "account-not-found".
- replaceWithStartingAccounts deletes every login and every account, then creates the starting accounts with their passwords hashed. Failed-login counts, which come in milestone 2, are kept (CON-17).

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| email | " Jo@Example.com " and "jo@example.com" become the same comparable email |
| passwords | A hash checks true for its password and false for one differing only in its 128th character |
| logins | loginEnd of a time is exactly 7 days after it |
| email | "jo@", "jo@example", an empty email and one with a space inside fail the shape check; "jo@example.com" passes |

Finding accounts and tokens in the database is covered by the CON-3, CON-13 and CON-17 integration tests.
