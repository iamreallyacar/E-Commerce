# Pages

Module design for the Pages component in [ARCHITECTURE.md](../ARCHITECTURE.md#pages): everything a browser sees and sends. Written in milestone 1 for the skeleton path; every later milestone adds its pages here. The From column says which slice of milestone 1 builds each part. Until slice 3 every viewer is a visitor, so the product pages pass no customer to Catalogue.

## MODULES

Pages is the Next.js App Router under src/app/, with its helpers in src/pages-support/.

| Module | File | Job | From |
| --- | --- | --- | --- |
| product list | src/app/page.tsx | The products on sale | Slice 2 |
| product page | src/app/products/[id]/page.tsx | One product; Add to cart for a logged-in customer from slice 4 | Slice 2 |
| log in | src/app/login/page.tsx and its server action | The login form; sets the login cookie | Slice 3 |
| cart | src/app/cart/page.tsx | The customer's cart and the Check out button | Slice 4 |
| address step | src/app/checkout/page.tsx and its server action | The shipping address form | Slice 5 |
| review step | src/app/checkout/review/page.tsx and its server action | The cart and address, and the Pay button | Slice 5 |
| confirmation | src/app/orders/[number]/page.tsx | The order and its status message | Slice 5 |
| notice endpoint | src/app/api/stripe/notices/route.ts | Stripe's payment notices (CON-2) | Slice 5 |
| who is asking | src/pages-support/who-is-asking.ts | The account behind the login cookie | Slice 3 |
| address entry | src/pages-support/address-entry.ts | The Zod schema for the address and its messages (SYS-40) | Slice 5 |
| prefectures | src/pages-support/prefectures.ts | Japan's 47 prefectures in English, such as Yamanashi, in their usual order; the choice's labels and values are these names | Slice 5 |
| login cookie | src/pages-support/login-cookie.ts | The login cookie's options, by the pure function loginCookieOptions(publicAddress, endsAt) | Slice 3 |
| showing | src/pages-support/showing.ts | Prices like ¥2,400 (slice 2) and addresses like SYS-52's (slice 5) | Slice 2 |

## PUBLIC FUNCTIONS AND TYPES

Pages' public interface is its pages and the notice endpoint at these addresses; it offers no functions to other components.

| Address | Method | Who | What |
| --- | --- | --- | --- |
| / | GET | Everyone | Each product as exactly one link to its product page, named with its name, with its first picture, price and "N available" or "Out of stock" |
| /products/[id] | GET | Everyone | Name as the main heading, every picture in order, description, price, "N available" or "Out of stock", and from slice 4, for a customer, an "Add to cart" button adding 1; "Product not found." or "This product is no longer available." for Catalogue's refusals |
| /login | GET, POST | Everyone | Email and Password fields and a "Log in" button; on success the product list |
| /cart | GET | Customers; until visitor carts come in milestone 4, a visitor is sent to /login | Each line, the subtotal, and a "Check out" button when the cart can check out |
| /checkout | GET, POST | Customers; when the cart can't check out, the cart opens instead (SYS-22) | Postcode, Prefecture (a choice of 47), City, Street address and Building and room, filled from the saved address, and "Continue" |
| /checkout/review | GET, POST | Customers | The cart and the address, and "Pay" |
| /orders/[number] | GET | The customer who placed it | The number as the main heading, a table of lines, "Total ¥N", the address and the status message |
| /api/stripe/notices | POST | Stripe | 200, 400 or 500 as CON-2 says |

```ts
function whoIsAsking(): Promise<AccountView | null>; // reads the login cookie, asks Accounts over CON-3
function yen(amount: number): string;                   // 2400 -> "¥2,400", by Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" }), whose ¥ is U+00A5, not ja-JP's fullwidth ￥
function shownAddress(address: SavedAddress): string; // SYS-52's form
function loginCookieOptions(publicAddress: string, endsAt: Date): { httpOnly: true; sameSite: "lax"; path: "/"; secure: boolean; expires: Date };
```

## DATA

| Data | Where | Notes |
| --- | --- | --- |
| Login cookie | Cookie hcs_login: the token, HttpOnly, SameSite=Lax, Path /, ending at the login's end, and Secure whenever PUBLIC_ADDRESS is https:// | Safari's engine drops Secure cookies on http://localhost, so local runs and system tests leave Secure off; the live store always sets it |
| Checkout address until Pay | The address step sends it to the review step's address as search parameters, and the review form sends it back with Pay in hidden fields | Never saved to the profile (SYS-23) |
| Return addresses | Success: PUBLIC_ADDRESS/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}, which Orders and Stripe fill in; leave: PUBLIC_ADDRESS/cart | |

## BEHAVIOR

- The work before every request, the reset check then ending due holds, has nothing to do until milestones 6 and 8, so the skeleton has none.
- next.config.ts turns on Cache Components, under which Next.js prerenders at build whatever doesn't wait for the request. Every page that reads the store's data therefore awaits connection() from next/server before reading, in a component inside a Suspense boundary, and uses no "use cache", so it is built at each request. Otherwise the build would read the database before its migrations run, since npm run build runs next build first, and would show counts frozen at build time. Each page.tsx is a thin shell that renders that component inside `<Suspense fallback={<p>Loading…</p>}>`; the product page passes its params promise down unawaited, and the component awaits params, then connection(), then calls Catalogue, since awaiting params outside the boundary would put request data in the prerendered shell. No page exports generateStaticParams.
- The product list shows each product as one link to /products/{id}, holding the name, the first picture, the price and "N available" or "Out of stock" at 0. The picture's alt text is empty, because the name in the same link already says what it shows, and a second name would make the link's name "Titanium Mug Titanium Mug". A product with no pictures shows no picture until the placeholder in milestone 3.
- The product page calls productForPage with the id from its address. It shows "Product not found." for "product-not-found" and "This product is no longer available." for "product-off-sale" as its main heading (SYS-13), answering 200, since SYS-13 asks only for the message, and otherwise the product. A single picture's alt text is the product's name, such as "Titanium Mug"; with several, each is the name, its place and the count, such as "Titanium Mug, picture 1 of 2".
- Logging in calls Accounts' logIn. On success it sets the login cookie and opens the product list; on the refusal it shows "The email or password is wrong." and keeps the email typed.
- Add to cart calls Cart's addToCart with quantity 1 and opens the cart; a refusal shows "Only N available." or "This product is no longer available." on the product page.
- The cart page shows "Your cart is empty." for an empty cart and offers Check out only when the cart can check out.
- The address step checks the entries with address entry and shows each wrong entry's message with what was typed kept (SYS-40, SYS-41), and otherwise opens the review step.
- Pay checks the address again, ignores anything else sent, and calls Orders' startPaying. On success it sends the browser to Stripe's page with a 303; "cart-cannot-be-bought" opens the cart; "payment-not-possible" shows "Payment isn't possible right now. Your cart is kept, so please try again later." on the review step.
- The confirmation calls Orders' orderForCustomer with the session_id search parameter, and shows "Order not found." for the refusal.
- The notice endpoint reads the raw body and the stripe-signature header and calls Orders' acceptPaymentNotice: 200 when it is accepted, 400 for "not-stripe" or a missing signature, and 500 for a failure, which Next.js logs.
- A page a visitor can't open sends them to /login. Staff, who have no pages until milestone 2, see "This page is for customer accounts." on customer pages (SYS-42).
- Pictures are shown with plain img elements, since staff can give addresses on any host, which next/image would need listed in advance; eslint.config.mjs turns off @next/next/no-img-element with a comment saying so. The placeholder for broken pictures comes in milestone 3.

## UNIT TESTS

| Module | Behavior | From |
| --- | --- | --- |
| showing | 2400 is shown as ¥2,400, 50 as ¥50 and 99999999 as ¥99,999,999, with the ¥ as U+00A5 | Slice 2 |
| showing | An address is shown as 〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3, with the building and room after the street when there is one | Slice 5 |
| address entry | A postcode of 4010301 or 401-0301 is accepted and kept as 401-0301 | Slice 5 |
| address entry | An empty postcode gives "Enter a postcode." and "12" gives "A postcode has 7 digits, like 401-0301." | Slice 5 |
| address entry | A prefecture not among the 47 gives "Choose a prefecture." | Slice 5 |
| address entry | Building and room is accepted at 100 characters and refused at 101 with "Building and room can be at most 100 characters." | Slice 5 |
| login cookie | An https:// address gives a Secure cookie and http://localhost:3100 doesn't; both are HttpOnly, SameSite=Lax and end at the login's end | Slice 3 |
| prefectures | There are exactly 47 prefectures, with no duplicates | Slice 5 |

The pages themselves are checked by the system tests.
