# System design

Not written yet. This layer starts once the requirements pass their approval gate, as recorded in STATUS in [TASKS.md](TASKS.md). Its sections are listed under `SYSTEM.md` in DIRECTORY in [CLAUDE.md](CLAUDE.md).

## TO SORT

Temporary. These notes were moved out of the README and the requirements because they describe how the store works rather than what its users need. None of them is decided yet. During the system design and architecture layers, each one is either written into its proper place or dropped, and then deleted from here. When this section is empty, it is removed.

### For system design

- Payments go through Stripe in test mode, using test keys only (REQ-20).
- A payment counts as confirmed only when Stripe tells the store directly, through a webhook, never because the customer's browser says so (REQ-21). The same confirmation arriving twice must only mark the order paid and reduce stock once.
- Prices, line totals and subtotals are always worked out by the store; prices sent from the browser are ignored (REQ-15.4).
- All of the store's text is in English, a constraint from the owner.
- Stripe test mode must refuse the non-test card number in REQ-20.3; confirm this with a spike.
- Every input from outside is checked, and errors come back in one consistent format (REQ-30).
- The store cancels an unpaid order only when Stripe says its payment session has expired, so the two can never disagree about whether a late payment counts (REQ-22.2).
- What counts as a valid picture web address, and what customers see if the picture can't be loaded (REQ-26.1).
- What an order number looks like (REQ-23, REQ-24).
- The time of day the demo resets (REQ-32.4).

### For architecture

- Stack candidates, moved from the README:
    - Frontend: React or Next.js with TypeScript, Tailwind CSS
    - Backend: Node.js (Express or Next.js API routes) with TypeScript
    - Database: PostgreSQL with Prisma ORM
    - Payments: Stripe (test mode)
    - Testing: Vitest or Jest, Playwright
    - CI/CD and hosting: GitHub Actions, Vercel, Render or Railway
- Login with sessions or JWTs (REQ-4).
- Access rules are enforced by the server; the browser only hides what a user can't use (REQ-6, REQ-24.4).
- A visitor's cart is kept in the browser's local storage (REQ-16.2).
- Passwords are stored with a slow password hash such as bcrypt or argon2 (REQ-5.1).
- Rate limiting on login (REQ-5.2).
- A CORS configuration.
- Stripe Checkout or Payment Intents. With Checkout, a session can be set to expire after 30 minutes, which could end the hold in REQ-22.2.
- Stripe treats yen as a zero-decimal currency, so amounts are whole yen with no cents.
- A hosted database, and starting data with demo accounts loaded by a seed script (REQ-32).

### Project needs

These go to VERIFICATION TOOLS in [CLAUDE.md](CLAUDE.md) and to `TESTING.md` when the walking skeleton sets them up, not into this file.

- Lint, type-check and every test level run on every push and pull request, in GitHub Actions.