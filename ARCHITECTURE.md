# Architecture

How the store is split into components, what each owns, and how they connect. How this layer is written and checked is in WORKFLOW in [CLAUDE.md](CLAUDE.md), and the behavior it builds is in [SYSTEM.md](SYSTEM.md), whose words are used here with the same meaning.

## STRUCTURE

The store is one Next.js app made of nine components. People reach it through their browser, and Stripe reaches it with payment notices. Every request from outside enters through Pages, which is the only component that talks to a browser. The only other ways in are run by the owner: the setup command, which is part of Demo, and the deploy build's settings check, which is part of Environment, so neither needs a connection. Below Pages, each component owns its own data and decisions and reaches other components only through the connections listed here. Every component reads its settings, the database and the time through Environment (CON-22), which the diagram leaves out to stay readable.

```mermaid
flowchart LR
    Browser([Browser]) -- CON-1 --> Pages
    Stripe([Stripe]) -- CON-2 --> Pages
    Pages -- CON-3 --> Accounts
    Pages -- CON-4 --> Catalogue
    Pages -- CON-5 --> Cart
    Pages -- CON-6 --> Orders
    Catalogue -- CON-7 --> Stock
    Cart -- CON-8 --> Catalogue
    Cart -- CON-9 --> Stock
    Orders -- CON-10 --> Cart
    Orders -- CON-11 --> Stock
    Orders -- CON-12 --> Payments
    Orders -- CON-13 --> Accounts
    Payments -- CON-14 --> Stripe
    Pages -- CON-16 --> Demo
    Demo -- CON-17 --> Accounts
    Demo -- CON-18 --> Catalogue
    Demo -- CON-19 --> Stock
    Demo -- CON-20 --> Cart
    Demo -- CON-21 --> Orders
    Browser -. loads pictures .-> Hosts([Picture hosts])
```

An arrow points from the component that asks to the component that answers. Picture hosts are the web addresses staff type for product pictures (SYS-14); the browser loads them directly, so no component talks to them.

### Connections

Every connection is a call inside the store's code, in whichever copy of the store is answering the request (see Hosting), except CON-1, CON-2 and CON-14, which cross the internet over https; on a copy run locally, for development, tests or CI, CON-1 and CON-2 may use http://localhost (SYS-53). Errors come in two kinds. A refusal is an expected outcome with a reason the caller can show or act on, such as "only 3 available"; it is returned, not thrown, and the connection's row lists them. A failure is anything else, such as the database being unreachable; it propagates with its context to Pages, which logs it and shows the framework's error page.

CON-15 belonged to a timer component that the move to Vercel removed, and its number isn't reused.

| ID | From → to | Used by | Sent | Returned | Refusals |
| --- | --- | --- | --- | --- | --- |
| CON-1 | Browser → Pages | SYS-1 to SYS-26, SYS-29 to SYS-45, SYS-47 to SYS-49, SYS-51 to SYS-54 | Page requests and form submissions over https (http://localhost on the owner's machine), with the login cookie when there is one, and the visitor's cart cookie when there is one | Pages, redirects, and the login cookie and visitor's cart cookie set or cleared | Each entry's message from SYS-40, the access messages from SYS-42, and the other messages SYS-1 to SYS-39 quote, shown on the page |
| CON-2 | Stripe → Pages | SYS-27, SYS-28, SYS-30, SYS-39, SYS-45 | A payment notice: Stripe's signed request body and its signature | 200 when the notice was handled, was already handled, or names an order the store doesn't have; 400 when the signature can't be verified | A failure returns 500, so Stripe sends the notice again later |
| CON-3 | Pages → Accounts | SYS-1 to SYS-8, SYS-21, SYS-23, SYS-42 | Registration details; email, password and the network address for a login; a login token to look up or end; profile changes | The new or logged-in account with a login token and its end time; the account behind a token (name, email, role, saved address) or none; the saved profile. Never a password or its hash | Email already in use; email or password wrong; too many attempts, with the minutes left; token unknown or ended |
| CON-4 | Pages → Catalogue | SYS-9 to SYS-13, SYS-35, SYS-36, SYS-38 | A product list request (search, category, price range, sort, page, and who is looking); a product to show; categories to list; staff product and category changes; a request for the low-stock list | Pages of products with what each list shows, including the available count for the viewer; one product; the categories; the staff product list with stock and held units; the low-stock list | Product not found; product off sale; category not found; nothing on this page; a category with this name exists; category still has N products; stock below held units, with the held count |
| CON-5 | Pages → Cart | SYS-15 to SYS-17, SYS-19 to SYS-22, SYS-24, SYS-49 | A customer's cart to show; a line to add, change or remove; a visitor's cart lines to check or to add to a customer's cart at login | The cart: each line with its product name, current price, quantity, line total and problem if any, the subtotal, and whether checkout can start | Only N available; product no longer available; the cart's problems as above, which Pages shows on the cart |
| CON-6 | Pages → Orders | SYS-18, SYS-25 to SYS-34, SYS-37, SYS-38, SYS-43 to SYS-45 | Before Pages handles a request, end the holds that are due; start paying for a customer, with the shipping address and the store's addresses for Stripe to return the customer to; a payment notice passed on from CON-2; an order to show for a customer (with the payment page reference from Stripe's return address, if any) or for staff; history and staff list requests; a status change; a request for the sales summary | How many due orders were cancelled, are waiting on a payment that succeeded, or couldn't be ended because Stripe couldn't be reached; the address of Stripe's payment page; the order with its status message; pages of orders; the revenue and number of counted orders | The cart can't be bought as it is; payment isn't possible right now; order not found; this order can't be marked as that status; nothing on this page; the notice isn't Stripe's |
| CON-7 | Catalogue → Stock | SYS-9, SYS-13, SYS-35, SYS-38 | Products whose numbers are wanted, and who is looking; a product's new stock; a new product's first stock | For each product, its stock, its held units and the count available to the viewer; the products with low stock, fewest first | Stock below held units, with the held count |
| CON-8 | Cart → Catalogue | SYS-15 to SYS-18, SYS-20 to SYS-22, SYS-24, SYS-25 | The products in a cart | For each, its current name, price and whether it is on sale, or that it doesn't exist | None |
| CON-9 | Cart → Stock | SYS-15 to SYS-18, SYS-20 to SYS-22, SYS-24, SYS-25 | The products in a cart and the customer, if any, inside the caller's transaction when there is one | The count available to that customer for each, locking those products' numbers until the transaction ends when asked to | None |
| CON-10 | Orders → Cart | SYS-18, SYS-25, SYS-27 | A customer's cart to read for paying, inside Orders' transaction; a customer's cart to empty | The checked cart as in CON-5, with the products locked as in CON-9; done, for emptying | None |
| CON-11 | Orders → Stock | SYS-25, SYS-27, SYS-30 | Units to hold for an order and its customer; an order whose holds end; an order whose held units are sold. Always inside Orders' transaction | Done | Not enough available, which can only happen if the caller skipped CON-10's lock, so Orders treats it as a failure |
| CON-12 | Orders → Payments | SYS-25 to SYS-30, SYS-39, SYS-45 | An order number, its lines, its total, the time its page must end and the return addresses from Pages, to open a payment page for; a payment page whose state to read; a payment page to end, which Payments answers by reading the page's state from Stripe whenever Stripe refuses to end it; a notice body and signature to verify | The payment page's reference and address; that the page is ended or had already ended, or that its payment already succeeded; the page's state, open, complete or expired; the verified notice, saying which order was paid, or that it is about something else | Stripe can't be reached or refused; the notice isn't Stripe's |
| CON-13 | Orders → Accounts | SYS-25, SYS-32, SYS-37 | A customer | Their name and email | Account not found |
| CON-14 | Payments → Stripe | SYS-25, SYS-26, SYS-29, SYS-30, SYS-39, SYS-45, SYS-49, SYS-50 | Over https with the test-mode secret key: create a Checkout Session in yen for the order's lines, with the order number attached, the time the session expires, and the return addresses for success and leaving; expire a Checkout Session; read a Checkout Session | The session's id and payment page address; the expired session, or Stripe's error that it can't be expired; the session with its state: open, complete or expired | Stripe's errors, and no answer within the time limit, which Payments turns into CON-12's refusals |
| CON-16 | Pages → Demo | SYS-39, SYS-45 | Reset if one is due, before Pages handles a request | Whether a reset ran | None |
| CON-17 | Demo → Accounts | SYS-5, SYS-39, SYS-46 | The starting accounts, inside Demo's transaction | Done, with every account and login replaced. Failed-login counts are kept, so a lockout lasts its full 15 minutes across a reset (SYS-5) | None |
| CON-18 | Demo → Catalogue | SYS-39, SYS-46 | The starting categories and products, with their fixed ids, inside Demo's transaction | Done, with every category and product replaced | None |
| CON-19 | Demo → Stock | SYS-39, SYS-46 | The starting stock of each product, inside Demo's transaction | Done, with all stock replaced and every hold removed | None |
| CON-20 | Demo → Cart | SYS-39, SYS-46 | The starting customer carts, inside Demo's transaction | Done, with every customer cart replaced | None |
| CON-21 | Demo → Orders | SYS-39, SYS-45, SYS-46 | Inside Demo's transaction: first, take the paying lock in exclusive mode and lock every order, which waits for any customer still starting to pay; then end every open payment page; then replace all orders with the starting orders | How many payment pages couldn't be ended; then done | None; pages that couldn't be ended are logged and the reset goes on (SYS-45) |
| CON-22 | Any component → Environment | SYS-3, SYS-5, SYS-25, SYS-27, SYS-30, SYS-35, SYS-36, SYS-39, SYS-46, SYS-50, SYS-53 | A setting's name; a request for the database or a new transaction; a request for the time | The checked setting's value; the database client or transaction; the current time | None at run time; a missing or wrong setting stops the store at start (SYS-46) |

## DESIGN

### Technology

| Choice | Used for | Reason |
| --- | --- | --- |
| TypeScript, strict | All code | One language for pages and server, and types catch mistakes between components |
| Next.js 16 (App Router) and React 19 | Pages, and the one app that runs every component | Pages are built on the server, so access and entry checks run there by default (SYS-44), and one app means one deploy, the same origin for pages and forms, and no CORS setup |
| Tailwind CSS 4 | Page layout and styles | Layouts that fit 360 and 1366 pixel screens (SYS-48) without a separate style system |
| PostgreSQL 18, on Neon's free plan | All stored data | Transactions and row locks make holding the last unit safe (SYS-25). Neon's free plan costs nothing, never pauses an unused project, and its 1 GB is far more than the demo needs |
| Prisma 7 | Reaching the database, and its migrations | Typed queries; row locks for holds use its raw queries |
| Zod 4 | Entry rules (SYS-40) | One schema per form, used for both checking and messages |
| argon2id, through @node-rs/argon2 | Password hashes (REQ-5.1) | A slow hash made for passwords. bcrypt was rejected because it reads only the first 72 bytes, less than SYS-40's 128 characters |
| Stripe Checkout, through the stripe package | The payment page and notices (SYS-26, SYS-45) | Stripe hosts the card form, so card details never reach the store, and its test mode never moves money (SYS-50) |
| Vitest | Unit and integration tests | Fast TypeScript tests; integration tests run against a real PostgreSQL in Docker |
| Playwright | System and acceptance tests | Drives Chrome, Edge, Firefox and Safari's engine at both screen sizes (SYS-48, SYS-51) |
| GitHub Actions | CI | Runs lint, type-check, every test level and the trace check on every push and pull request |
| Node.js 24 LTS | Running the store's code | The current long-term support release |
| Vercel, Hobby plan | Running the store and giving it its public address | Costs nothing, runs Next.js without setup, ends https and sends http:// to https:// (SYS-47, SYS-53), and keeps the demo off the owner's home network |

### Hosting

- The live demo runs on Vercel's free Hobby plan, with its database on Neon's free plan. Both cost nothing, and nothing runs on the owner's home network, so a break-in through the store reaches only the demo's data and the store's settings, and Stripe's test mode means those settings can't move money (SYS-50). The Hobby plan is for non-commercial use, which this portfolio project is.
- Vercel gives the store its public https address on a vercel.app name, ends the https connection and sends http:// requests to https:// (SYS-47, SYS-53). The database is reached only with the password held in the store's settings.
- Vercel runs the store's code only while requests arrive and may run several copies at once, so no component keeps anything in memory between requests, and nothing runs on a timer inside the store. The two pieces of timed work need no timer: both run at the first request after they are due (see Cancelling in Design rules and Demo reset and setup in DATA FLOW), and Stripe also ends each payment page by itself at the end the store gave it (see Payment page end in Design rules). Vercel's free plan runs scheduled jobs at most once a day and up to 59 minutes late, which is why neither relies on one.
- Neon suspends the database after 5 minutes without queries and wakes it at the next one, and its free plan has 100 compute hours a month. The database runs at Neon's smallest size, where staying awake all month would use about 180 hours, so the store never queries the database on a timer. Every request queries it, so heavy traffic, such as a bot visiting every few minutes all month, could use up the hours too; then the demo is down until the next month. This risk is accepted, since the demo needs no uptime, and the owner can watch the hours on Neon's dashboard.
- The store reaches Neon through its pooled connection, because many short-lived copies would otherwise use up the database's connections. Migrations use the direct connection. The store runs in Vercel's Singapore region, next to the database in Neon's Singapore region, which is Neon's nearest to Japan, so each query stays inside one region.
- Deploying: Vercel builds and deploys the main branch each time it changes. The build checks the settings (SYS-46) and runs the database migrations before the new version goes live, so a failed check or migration leaves the previous version running. Each migration runs in its own transaction, because Prisma doesn't add one and a failed migration would otherwise leave its first statements applied under the running version. A failed migration then blocks every later deploy until it is marked rolled back, which is a step the owner runs by hand. Preview deployments of other branches are turned off, because they would share the one database. The demo is down whenever Vercel or Neon is, which SYSTEM.md allows, since it sets no uptime target.

### Design rules

- Data ownership: each component owns its tables, and only that component's code reads or writes them. Others ask through a connection. All tables live in one database, so work that must happen all or nothing across components runs in one transaction that the caller opens and passes along the connection.
- Holding the last unit: when a customer starts paying, Orders opens one transaction, reads the cart through Cart, which asks Stock to lock the cart's products' numbers, creates the order and its holds, talks to Stripe, and commits only when everything worked. Another customer starting to pay for the same products waits for that transaction, so two customers can't hold the same last unit (SYS-25). The lock stays held while Stripe is called, so every Stripe call has a time limit of 10 seconds. Every transaction with Stripe calls inside it, which are Orders' when paying and when ending a due hold and Demo's reset, has its own time limit set longer than those calls by the component that opens it.
- Lock order: locks are always taken in one order: Demo's reset lock, then Orders' paying lock, then orders, then stock, with Stock locking products in one fixed order. Every transaction that starts paying takes the paying lock first in shared mode, so customers starting to pay don't wait for each other on it, and the reset takes it in exclusive mode before it touches any order or stock, so the reset waits for every customer still starting to pay, and anyone who starts paying during the reset waits for it. The payment notice and the end of a hold lock their order before asking Stock. So no two transactions can each wait for the other, and a payment page opened by a customer still starting to pay when the reset begins is seen and ended by it (SYS-39).
- Order of Stripe calls when paying again: the new payment page is opened before the earlier one is ended, so if opening fails the earlier order and its page are untouched (SYS-25). If ending the earlier page then fails, the new page is ended and the transaction rolled back; if that also fails, the new page belongs to no order, and a payment on it changes nothing (SYS-28). Both are logged.
- Cancelling: an order is cancelled only after Stripe confirms its payment page can no longer take payment, by ending it with Stripe's expire call or, when Stripe refuses to expire it, by reading the session and finding it expired. Stripe may give one error for a page that is paid and one that has ended, so whenever Stripe refuses to expire a page, Payments reads the session's state before answering. Before Pages handles any request, it asks Orders to end the holds that are due, so whoever looks at the store sees an order cancelled from the first request after its 30 minutes (SYS-30). If the session is complete, the order is left pending for the payment notice to mark it paid. Whenever an order is left pending, because Stripe can't be reached or because its payment succeeded and the notice hasn't arrived, Orders records when it tried and tries again only at a request a minute or more later, so a missing notice or an outage slows at most one request a minute. Each due order is locked while it is handled, so two copies of the store don't handle it at once, and the Stripe calls for several due orders run at the same time, so a request waits at most one 10-second time limit for them.
- Payment page end: so that a payment page also stops taking payment while nobody uses the store, Orders gives each page an end 30 minutes after the customer started paying, and Payments sets the session's expiry to that time, but never less than 30 minutes and 30 seconds after it creates the session. Stripe accepts no expiry sooner than 30 minutes after it creates the session, and the Stripe spike found an expiry a little under 30 minutes by the store's clock accepted only sometimes, so the 30 seconds cover the delay and the difference between clocks. Payments creates the session within seconds of the customer starting to pay, so the page ends at most about 30 seconds after the end Orders gave it, inside the 31 minutes of SYS-30. The Stripe spike showed Stripe ends the page at its expiry to the second.
- Payment notices: only Stripe's checkout.session.completed notice with a paid status marks an order paid, verified with the webhook signing secret, and every other notice changes nothing. Marking paid, selling the held units and emptying the cart happen in one transaction, and only when the order is still pending, so a repeated notice changes nothing (SYS-27, SYS-28).
- Being confirmed: Stripe's success return address carries the Checkout Session id, but that id is also in the payment page's own address, so a matching id alone doesn't prove payment. The confirmation of a pending order says "Your payment is being confirmed." only when that id matches the order's payment page and Payments reads the page from Stripe as complete; otherwise it says "This order hasn't been paid yet." (SYS-29, SYS-44). If Stripe can't be reached for that read, a matching id is taken as enough, as SYS-45 says.
- Logins: a login is a random token kept in the database and sent to the browser as a cookie that is HttpOnly and SameSite=Lax, ending 7 days after login, and Secure whenever the store's address is https://, which the live store's always is (SYS-53). Local runs and system tests use http://localhost, where Safari's engine drops Secure cookies, so there the cookie isn't Secure. Logout and the demo reset delete the stored token, so the old cookie stops working (SYS-3, SYS-4, SYS-39). Signed tokens such as JWTs were rejected because they can't be ended before they expire.
- Network address for the lockout: the store reads the visitor's address from the x-real-ip header, which Vercel sets to the address that connected to it. That header can be trusted only because Vercel writes it itself instead of passing on one the visitor sent, as the hosting spike showed. Locally and in system tests nothing sets it, so the test setup sends it in Vercel's place.
- Server-side checks: every access rule (SYS-42) and entry rule (SYS-40) is checked in Pages' server code, whatever the browser sent; the browser only hides controls a person can't use (SYS-44). Prices always come from Catalogue at the moment of paying, never from the request (SYS-18). Next.js checks that form submissions come from the store's own pages, and no other origin is allowed.
- Text shown as written: React escapes everything it shows, the store never inserts raw HTML, and a Content Security Policy blocks scripts the store didn't send (SYS-54).
- Visitor carts: a visitor's cart lives only in a cookie that Pages sets from the server, so the demo reset can't touch it (SYS-19, SYS-39). The cookie lasts a year after the cart last changed, well past SYS-19's 30 days, and is renewed at every change. A cookie holds about 4 KB, which fits a few hundred lines, so when one isn't enough Pages spreads the lines over more cookies, and the shop's few hundred products need no limit on the number of lines. It isn't kept in the browser's local storage, because Safari deletes storage written by a page's scripts after 7 days of use without a visit, which would break SYS-19 in Safari (SYS-51), while it keeps a cookie set by the server for as long as the cookie asks. The starting products have fixed ids, so after a reset a visitor's line for a starting product still finds it, and a line for a product added since finds nothing and is marked "No longer available." (SYS-17).
- Money: amounts are whole yen in whole-number types everywhere, which is also how Stripe expects yen (zero-decimal currency).
- Stripe account: the store's Stripe account is set to Japan, so it pays out in yen and its limits are the yen limits in SYS-49. An account set to another country refuses any payment worth less than that country's minimum after conversion, which the Stripe spike found when ¥50 was refused.
- Time: every component reads the time from Environment. In the test build, system tests can move that clock forward, which is how the 7-day, 15-minute, 30-minute and 04:00 checks run without waiting. Outside the test build there is no way to move it.
- Stripe address: Payments takes the Stripe API address from Environment, so system tests can point it at a stand-in that is unreachable, refuses, holds notices back, or reports a page as already ended (SYS-30, SYS-45). The checks that need Stripe's real payment page (SYS-26) run against Stripe's test mode.
- Starting pictures: the starting products' pictures are the store's own image files, served by the store and stored as addresses on the store's own address, which is https:// on the live demo, so they always load (SYS-46) and borrow nothing from elsewhere (PURPOSE in [README.md](README.md)).

### Spikes

Each spike is a small throwaway program kept outside the main code and deleted once its result is recorded here.

| Spike | Question | Result |
| --- | --- | --- |
| Stripe Checkout in yen | In test mode: does a Checkout Session take ¥50 and ¥2,400 in yen; what is the earliest expiry a session accepts, and is its payment page refused from that time; does the expire call stop the page taking payment; what does expiring a completed session, and an already expired one, return; does the 4000 1234 5678 9017 card get refused, given it passes the Luhn check; does the signature check refuse a forged notice; how soon after paying does the notice arrive? | Run 2026-11-26 with a throwaway script in the Stripe sandbox. ¥50 was first refused because the sandbox was set to a country whose currency has a higher minimum than ¥50 after conversion; once the account was set to Japan, ¥50 and ¥2,400 were both paid (see Stripe account in Design rules). An expiry 30 minutes after Stripe creates the session was accepted every time, one 29 minutes after was accepted only sometimes, and shorter ones never; Stripe ended the page at its expiry to the second, and paying on a page left open past it was refused. The expire call ended an open page, which then refused payment. Expiring a completed session and an already expired one both returned a 400 error naming the session's state, complete or expired. The 4000 1234 5678 9017 card was refused as not a test card. The signature check refused a forged notice and one with no signature. Through the Stripe CLI, notices arrived 0.4 to 1.4 seconds after Stripe created them. |
| Vercel and Neon | Does http:// on the vercel.app address end up at https://; which header carries the visitor's real network address, and is a value the visitor sends in it replaced; do transactions with row locks work through Neon's pooled connection from a Vercel function, with a 10-second outside call inside one; how long does the first request take after Neon has suspended the database; does a failed settings check or migration in the build leave the previous version live; does Neon's free plan offer PostgreSQL 18; do Stripe's notices reach the store's endpoint? | Run 2026-11-26 with a throwaway Next.js 16 and Prisma 7.10 app on the Hobby plan in Vercel's Singapore region (sin1) and a free Neon project in Singapore. http:// answers 308 to https://. Vercel sets x-forwarded-for, x-real-ip and x-vercel-forwarded-for to the connecting address and replaces any value the visitor sends in them. Through the pooled connection, a row lock held across a 10-second wait made a second request wait about 9 seconds and then go ahead, and a transaction-level lock behaved the same; Prisma's default 5-second transaction limit ended that transaction with an error, as Holding the last unit in Design rules expects. After 7 minutes without queries the first request took 2.0 seconds, 0.8 of them waking the database, and the next took 0.4 seconds. A deploy that failed the settings check and one that failed a migration both ended in an error with the previous version still live. A failed migration keeps the statements before the failure unless it runs in its own transaction, and blocks every later deploy until it is marked rolled back (see Deploying in Hosting). Neon offers PostgreSQL 18 (18.7) as its default. A Stripe test notice reached the endpoint within seconds and passed the signature check, and a forged one was refused with 400. |
| argon2id on Vercel | Does the prebuilt native code in @node-rs/argon2 load in a Vercel function, and how long do hashing and checking a 128-character password take with OWASP's baseline of 19 MiB, 2 passes and 1 lane? | Run 2026-11-26 with a throwaway Next.js 16 app on the Hobby plan in Vercel's Singapore region. It loaded with no setup. Hashing took 21 to 39 milliseconds and checking about 20. The right password matched, and one differing only in its 128th character didn't. |

## DATA FLOW

```mermaid
flowchart LR
    subgraph Browser
        LocalCart[(Visitor cart cookie)]
        Cookie[(Login cookie)]
    end
    subgraph Store [Store on Vercel]
        Pages
        Domain[Accounts, Catalogue, Stock, Cart, Orders]
        Payments
        Demo
    end
    DB[(PostgreSQL on Neon: one set of tables per component)]
    Stripe([Stripe])
    LocalCart -- lines --> Pages
    Cookie -- token --> Pages
    Pages --> Domain
    Pages --> Demo
    Demo --> Domain
    Domain -- own tables --> DB
    Domain --> Payments
    Payments -- sessions, expiry --> Stripe
    Stripe -- payment page --> Browser
    Stripe -- payment notices --> Pages
```

Each walkthrough below covers the SYS items named in its heading. Every request, whether a page, a form or a Stripe notice, starts with Pages asking Demo to reset if one is due (step 1 of Demo reset and setup) and then asking Orders to end the holds that are due (Hold ends after 30 minutes). Every walkthrough then starts with Pages checking who is asking, as in the first one.

### Who is asking (SYS-3, SYS-4, SYS-7, SYS-42, SYS-44)

1. The browser sends a request to Pages over CON-1, with the login cookie if it has one.
2. Pages sends the cookie's token to Accounts over CON-3. Accounts answers with the account behind it, or none if the token is unknown, was deleted at logout or reset, or is past its 7-day end, which it learns from Environment's clock over CON-22.
3. Pages checks its access rules for that page or form and that role (SYS-42). If they refuse, it shows the login page or the access message and calls no other component.

### Register and log in (SYS-1, SYS-2, SYS-5, SYS-6, SYS-21, SYS-40)

1. The browser sends the form over CON-1, with the visitor's cart cookie.
2. Pages checks the entries against SYS-40 and shows every wrong entry's message if any fail, keeping what was typed (SYS-41).
3. Pages sends the details to Accounts over CON-3, with the network address from Vercel's header for a login.
4. Accounts checks the lockout count for that email and address, then the password hash, and answers with a new login token or a refusal. It never returns the password or its hash.
5. For a customer, Pages sends the visitor's lines to Cart over CON-5, which adds them to the customer's cart. Cart checks each product with Catalogue over CON-8 and Stock over CON-9, so a line over the available count is kept and marked.
6. Pages sets the login cookie and clears the visitor's cart cookie. For staff, it does the same without step 5.

### Log out (SYS-4, SYS-21)

1. Pages sends the token to Accounts over CON-3, which deletes it.
2. Pages clears the login cookie and sets no visitor's cart cookie, so the browser's cart is empty, since the customer's cart stays with the account.

### Profile (SYS-8, SYS-23)

1. Pages asks Accounts for the account over CON-3 and shows it, or checks the changes against SYS-40 and sends them to Accounts to save.
2. The checkout address step asks Accounts for the saved address the same way, to fill itself in.

### Browse, search and product pages (SYS-9 to SYS-13)

1. Pages checks the search, category, price range, sort and page number against SYS-40.
2. Pages sends them to Catalogue over CON-4, with the customer if one is logged in.
3. Catalogue finds the matching products that are on sale and asks Stock over CON-7 for their available counts for that viewer.
4. Catalogue returns the page; Pages shows each count, or "Out of stock" at 0, and the browser replaces any picture that doesn't load with "No picture available" (SYS-14).
5. A product page asks Catalogue over CON-4 for that one product, which Catalogue refuses as not found or off sale, and otherwise returns with its available count from Stock over CON-7 as in step 3 (SYS-13).
6. The category list asks Catalogue over CON-4 for the categories (SYS-12).

### Customer cart (SYS-15 to SYS-17, SYS-20, SYS-49)

1. Pages sends the change to Cart over CON-5, after checking the quantity against SYS-40.
2. Cart asks Catalogue over CON-8 for each product's name, current price and whether it is on sale, and asks Stock over CON-9 how many are available to this customer, counting the customer's own held units as available.
3. Cart refuses a change past the available count, or saves it, and returns the whole cart with each line's problem and whether checkout can start, which needs no problems and a subtotal of at most ¥99,999,999.
4. Pages shows the cart, which is the same in every browser because it is kept with the account.

### Visitor cart (SYS-15 to SYS-17, SYS-19)

1. The browser keeps the cart lines in the visitor's cart cookie, which Pages set, and sends it with every request over CON-1.
2. To add or change a line, or to show the cart, Pages sends the cookie's lines and the change to Cart over CON-5 to check.
3. Cart checks them as in step 2 of Customer cart, with no customer, and returns the checked cart or the refusal.
4. Pages sets the cookie to the new lines only if Cart accepted them, and shows the cart.

### Checkout steps (SYS-22 to SYS-24)

1. Starting checkout, Pages asks Cart over CON-5 for the customer's cart, and sends the person back to the cart if checkout can't start. A visitor is sent to log in first, then joined as in Register and log in.
2. The address step is filled in from Accounts as in Profile. Pages checks the entered address against SYS-40, and the browser keeps it in the checkout form until Pay; it is never saved to the profile.
3. The review step asks Cart for the cart again and shows it with the address. Going back changes nothing anywhere.

### Start paying (SYS-18, SYS-25, SYS-26, SYS-32, SYS-43, SYS-45)

1. Pressing Pay sends the address to Pages over CON-1, which checks it against SYS-40 and sends it with the customer to Orders over CON-6. Any price in the request is ignored.
2. Orders opens a transaction from Environment over CON-22, takes the paying lock and locks the customer's pending orders (Lock order in Design rules), and reads the cart from Cart over CON-10. Cart checks it as in Customer cart and has Stock lock the products' numbers. If checkout can't start, Orders rolls back and Pages shows the cart with its problems.
3. Orders creates a pending order with a new order number, the customer's name from Accounts over CON-13, the address, and each line's name and price from Cart, and asks Stock over CON-11 to hold its units.
4. Orders asks Payments over CON-12 to open a payment page that ends 30 minutes after this start, with the return addresses Pages sent, and Payments creates a Checkout Session with Stripe over CON-14. If Stripe can't be reached or refuses, Orders rolls back and Pages shows "Payment isn't possible right now. Your cart is kept, so please try again later."
5. If the customer had an earlier pending order, Orders asks Payments over CON-12 to end its payment page. If Stripe confirms, Orders cancels that order and asks Stock over CON-11 to end its holds. If Stripe can't, or says that payment already succeeded, Orders asks Payments to end the new page, rolls back, and Pages shows the same message as in step 4.
6. Orders commits and returns the payment page's address, and Pages sends the browser to Stripe.
7. On Stripe's page, a successful test card sends the browser to the confirmation with the session id, a declined card stays on Stripe's page, and leaving sends the browser to the cart (SYS-26).

### Payment accepted (SYS-27, SYS-28, SYS-45)

1. Stripe sends a payment notice to Pages over CON-2, and Pages passes the body and signature to Orders over CON-6.
2. Orders asks Payments over CON-12 to verify it. A notice Payments can't verify is refused, and Pages answers 400. A notice about anything other than a completed, paid session changes nothing.
3. In one transaction, if the order exists and is pending, Orders marks it paid, asks Stock over CON-11 to sell its held units, which lowers the stock, and asks Cart over CON-10 to empty the customer's cart. If the order is already paid or doesn't exist, nothing changes.
4. Pages answers 200, so Stripe stops sending the notice.

### Confirmation and own orders (SYS-29, SYS-31 to SYS-33)

1. Pages sends the order number, the customer and any session id from Stripe's return address to Orders over CON-6.
2. Orders answers "Order not found." for an order that isn't this customer's or doesn't exist, without calling Stripe.
3. For a pending order whose payment page matches that session id, Orders asks Payments over CON-12 to read the page's state, which Payments does with Stripe over CON-14. Orders returns the order as it was kept at paying, with its status message chosen as in Being confirmed in Design rules.
4. For the history, Orders returns the customer's paid, shipped and delivered orders, newest first, 20 to a page.

### Hold ends after 30 minutes (SYS-30, SYS-45)

1. Before handling any request, and after the reset check in Demo reset and setup, Pages asks Orders over CON-6 to end the holds that are due.
2. Orders finds the pending orders started 30 minutes ago or more, by Environment's clock, leaving out those it tried less than a minute ago, and for each asks Payments over CON-12 to end its payment page, which Payments does with Stripe over CON-14.
3. When Stripe confirms, or Payments finds the page had already ended, Orders cancels the order and asks Stock over CON-11 to end its holds, in one transaction. The cart isn't touched, so it keeps its lines. When Payments finds the payment already succeeded, Orders leaves the order pending for the notice. When Stripe can't be reached, Orders leaves it pending too. In both cases Orders records when it tried and tries again only at a request a minute or more later.
4. Pages then handles the request, so what it shows already counts the cancelled orders' units as available.
5. While nobody uses the store, Stripe still ends the page at the end Orders gave it (Payment page end in Design rules), so it stops taking payment, and the order is cancelled at the next request.

### Staff products and categories (SYS-35, SYS-36)

1. Pages checks the entries against SYS-40 and sends the change to Catalogue over CON-4.
2. For a stock change, Catalogue asks Stock over CON-7 to set it in the same transaction, and Stock refuses a number below the held units. A new product gets its first stock the same way.
3. For a category, Catalogue checks the name is unused and, for a delete, that no product is in it.
4. The staff product list asks Stock over CON-7 for each product's stock and held units.

### Staff orders and overview (SYS-34, SYS-37, SYS-38)

1. Pages sends the list request, the order to open or the status change to Orders over CON-6. Orders allows only paid to shipped and shipped to delivered.
2. For the staff order page, Orders asks Accounts over CON-13 for the customer's email.
3. The overview asks Orders over CON-6 for the revenue and count of paid, shipped and delivered orders, and asks Catalogue over CON-4 for the low-stock list. Catalogue asks Stock over CON-7 for products with 5 or fewer in stock, fewest first, and keeps only those on sale.

### Demo reset and setup (SYS-39, SYS-45, SYS-46)

1. Before handling any request, whether a page, a form or a Stripe notice, Pages asks Demo over CON-16 to reset if one is due. One is due when no reset has run since the most recent 04:00 Japan time, by Environment's clock, so the reset runs at the first request after 04:00, and a reset missed while nobody used the store runs at the next request. Demo opens one transaction for the check and the whole reset, and first takes a lock that lasts until that transaction ends, since Neon's pooled connection doesn't keep a lock past a transaction. So when several requests arrive at once, only one runs the reset, and the others wait for it and then find no reset due. A payment page opened before 04:00 can still take payment until that first request ends it, and never past the end Orders gave it (Payment page end in Design rules); a payment made on it is for an order the reset removes, so its notice changes nothing (SYS-28, SYS-30, SYS-39).
2. In that transaction, Demo asks Orders over CON-21 to lock every order, which takes the paying lock and waits for any customer still starting to pay (Lock order in Design rules), and then to end every open payment page, which Orders does through Payments over CON-12 and Payments with Stripe over CON-14, with the Stripe calls run at the same time. Pages that can't be ended are logged and the reset goes on.
3. In the same transaction, Demo gives each component its part of the starting data: Orders over CON-21, Cart over CON-20, Stock over CON-19, Catalogue over CON-18 and Accounts over CON-17. Accounts' part deletes every login, so everyone is logged out. Demo records the time of the reset and commits.
4. Visitor carts aren't touched, because they live in browsers.
5. Setting the store up runs the same reset once from the setup command, which is part of Demo, so the starting data is the same at setup and at every reset.

### Starting the store (SYS-46, SYS-50, SYS-53)

1. When the store is built for a deploy, and again when each copy of it starts, Environment reads every setting and checks it. A missing setting, a Stripe key that isn't a test-mode key, or a store address that isn't https://, other than an http:// address on localhost, fails the build, so that version never goes live, and stops a copy that starts with it anyway, each time with a message naming the setting.

## COMPONENTS

Each component's file in MODULES/ is written in the first milestone that touches it.

### Pages

- Responsibility: everything a browser sees and sends: pages, forms, and the endpoint for Stripe's notices.
- Implements: SYS-1 to SYS-45, SYS-47 to SYS-49, SYS-51 to SYS-54.
- Owns: the visitor's cart cookie; the checkout address until Pay; the addresses Stripe returns the customer to; the login cookie; which pages and actions each role may use (SYS-42); the entry rules and their messages (SYS-40, SYS-41); the work done before every request and its order (the reset check, then ending due holds); taking the visitor's network address from Vercel's header; how things are shown, including prices, dates in Japan time, addresses (SYS-52), the picture placeholder (SYS-14) and layouts for both screen sizes (SYS-48); and the Content Security Policy (SYS-54).
- Connections: CON-1, CON-2, CON-3, CON-4, CON-5, CON-6, CON-16, CON-22.
- Module design: [MODULES/pages.md](MODULES/pages.md).

### Accounts

- Responsibility: who people are and whether they are logged in.
- Implements: SYS-1 to SYS-8, SYS-21, SYS-23, SYS-25, SYS-32, SYS-37, SYS-39, SYS-40, SYS-42.
- Owns: accounts with their name, email, password hash, role and saved address; logins; failed-login counts. Decides whether a password is right, when a login ends (7 days), the lockout (SYS-5), that an email is used only once, and that no account becomes staff after setup (SYS-7).
- Connections: CON-3, CON-13, CON-17, CON-22.
- Module design: [MODULES/accounts.md](MODULES/accounts.md).

### Catalogue

- Responsibility: what the shop sells and how customers find it.
- Implements: SYS-9 to SYS-13, SYS-15 to SYS-18, SYS-21, SYS-24, SYS-25, SYS-35, SYS-36, SYS-38 to SYS-40.
- Owns: products with their name, description, price, pictures, category, on-sale state and time added; categories. Decides which products are shown, search, filter, sort and paging (SYS-9 to SYS-11), that category names are unique, and that only an empty category can be deleted (SYS-36).
- Connections: CON-4, CON-7, CON-8, CON-18, CON-22.
- Module design: [MODULES/catalogue.md](MODULES/catalogue.md).

### Stock

- Responsibility: how many of each product there are and who is holding them.
- Implements: SYS-9, SYS-13, SYS-15 to SYS-17, SYS-21, SYS-25, SYS-27, SYS-30, SYS-35, SYS-38 to SYS-40.
- Owns: each product's stock; holds, each naming its order, customer, product and units. Decides what is available to whom (stock minus other customers' holds), what is low stock (5 or fewer, counting held units), and that stock can't go below the held units (SYS-35).
- Connections: CON-7, CON-9, CON-11, CON-19, CON-22.
- Module design: [MODULES/stock.md](MODULES/stock.md).

### Cart

- Responsibility: what each customer means to buy, and whether it can be bought as it is.
- Implements: SYS-15 to SYS-22, SYS-24, SYS-25, SYS-27, SYS-39, SYS-49.
- Owns: customers' carts. Decides how lines join (one line per product, quantities added), each line's problem (SYS-17), and whether checkout can start, including the ¥99,999,999 limit (SYS-49). Checks visitors' lines the same way without keeping them.
- Connections: CON-5, CON-8, CON-9, CON-10, CON-20, CON-22.
- Module design: [MODULES/cart.md](MODULES/cart.md).

### Orders

- Responsibility: orders from the moment a customer starts paying until they are delivered or cancelled.
- Implements: SYS-18, SYS-25 to SYS-34, SYS-37 to SYS-39, SYS-43 to SYS-45.
- Owns: orders with their number, customer, customer name, address, lines with name, quantity and price, status, payment page reference and start time. Records when it last tried to end each due order. Owns the paying lock (Lock order in Design rules). Decides the time limit of the transactions it opens, order numbers (SYS-43), every status change and who may make it (SYS-34), when a hold is due to end (30 minutes), what the confirmation says (SYS-29), that customers see only their own orders (SYS-33), which orders the history lists (SYS-31), and which orders count as revenue (SYS-38).
- Connections: CON-6, CON-10, CON-11, CON-12, CON-13, CON-21, CON-22.
- Module design: [MODULES/orders.md](MODULES/orders.md).

### Payments

- Responsibility: talking to Stripe.
- Implements: SYS-25 to SYS-30, SYS-39, SYS-45, SYS-49, SYS-50.
- Owns: no stored data. Decides how an order becomes a Checkout Session, including its expiry and the 30-second margin, how Stripe's answers and errors become CON-12's answers and refusals, the 10-second time limit, and whether a notice is Stripe's.
- Connections: CON-12, CON-14, CON-22.
- Module design: [MODULES/payments.md](MODULES/payments.md).

### Demo

- Responsibility: the starting data and putting it back.
- Implements: SYS-7, SYS-39, SYS-45, SYS-46.
- Owns: the starting data, including the fixed product ids, the demo accounts and the starting pictures; the time of the last reset; when a reset is due, that only one runs at a time, the order of its steps, and the time limit of its transaction.
- Connections: CON-16, CON-17, CON-18, CON-19, CON-20, CON-21, CON-22.
- Module design: [MODULES/demo.md](MODULES/demo.md).

### Environment

- Responsibility: what the store runs on: its settings, its database connection and its clock.
- Implements: SYS-46, SYS-50, SYS-53, the clock behind SYS-3, SYS-5, SYS-30 and SYS-39, and the transactions behind SYS-25, SYS-27, SYS-30, SYS-35, SYS-36 and SYS-39.
- Owns: the settings and their checks, including refusing a key that isn't a Stripe test-mode key and a store address that isn't https://, except on localhost; the database client and transactions; the current time, and in the test build only, a way to move it.
- Connections: CON-22.
- Module design: [MODULES/environment.md](MODULES/environment.md).

## EXTENDING

- A new area of the shop, such as reviews from the backlog, becomes a new component that owns its own tables and is reached from Pages. It may ask the components below Pages for what it needs, but nothing may ask Pages, and no two components may ask each other.
- A new outside service gets its own component in front of it, as Payments is for Stripe, so the rest of the store depends on its contract and not on the service.
- New timed work can't use a timer inside the store (see Hosting). It runs at the first request after it is due, as the demo reset and the end of holds do, and is done by the component that owns the data.
- Anything added to the starting data goes into Demo and reaches the owning component through its reset connection.
