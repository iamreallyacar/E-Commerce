# Architecture

## STRUCTURE

To be written once the project is scaffolded.

## DESIGN

### Data model

| Entity    | Key fields                                                        |
|-----------|-------------------------------------------------------------------|
| User      | id, name, email, passwordHash, role, address                      |
| Category  | id, name, slug                                                    |
| Product   | id, name, slug, description, price, stock, images, categoryId     |
| Cart      | id, userId                                                        |
| CartItem  | id, cartId, productId, quantity                                   |
| Order     | id, userId, status, total, shippingAddress, paymentId, createdAt  |
| OrderItem | id, orderId, productId, quantity, unitPrice                       |

OrderItem.unitPrice is copied from the product at purchase time, so later price changes don't alter past orders.

## DATA FLOW

To be written once the project is scaffolded.

## SYSTEMS

To be written once the project is scaffolded.

## EXTENDING

To be written once the project is scaffolded.

## TO SORT

Temporary. Notes moved here from SYSTEM.md once the system design layer had placed everything that belongs to it. During the architecture layer each is written into its proper place or dropped, and then deleted from here. When this section is empty, it is removed.

### For architecture

- Stack candidates, moved from the README:
    - Frontend: React or Next.js with TypeScript, Tailwind CSS
    - Backend: Node.js (Express or Next.js API routes) with TypeScript
    - Database: PostgreSQL with Prisma ORM
    - Payments: Stripe (test mode)
    - Testing: Vitest or Jest, Playwright
    - CI/CD and hosting: GitHub Actions, Vercel, Render or Railway
- Login with sessions or JWTs (SYS-3, SYS-4).
- Access rules are enforced by the server; the browser only hides what a user can't use (SYS-42, SYS-44).
- A visitor's cart is kept in the browser's local storage (SYS-19), and must be emptied after a demo reset (SYS-39).
- Passwords are stored with a slow password hash such as bcrypt or argon2 (REQ-5.1). bcrypt reads only the first 72 bytes, which matters for the 128-character limit in SYS-40.
- Rate limiting on login (SYS-5).
- A CORS configuration.
- Stripe Checkout hosted page (SYS-26). A Checkout session can't be set to expire sooner than 30 minutes after it is created, so ending the hold on time (SYS-30) needs Stripe's call that expires a session early, and cancelling only after Stripe confirms the session is expired keeps a late payment from landing on a cancelled order.
- Stripe treats yen as a zero-decimal currency, so amounts are whole yen with no cents.
- Spike: confirm Stripe test mode refuses the non-test card in SYS-26. The number 4000 1234 5678 9017 passes the Luhn check, so Stripe can't refuse it for being malformed.
- A hosted database, and starting data with demo accounts loaded by a seed script (SYS-46).

### Project needs

These go to VERIFICATION TOOLS in [CLAUDE.md](CLAUDE.md) and to `TESTING.md` when the walking skeleton sets them up.

- Lint, type-check and every test level run on every push and pull request, in GitHub Actions.
