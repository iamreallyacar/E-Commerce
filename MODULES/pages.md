# Pages

Module design for the Pages component in [ARCHITECTURE.md](../ARCHITECTURE.md#pages): everything a browser sees and sends. Written in milestone 1 for the skeleton path; every later milestone adds its pages here. The From column says which slice of milestone 1 builds each part. In slice 2 every viewer was a visitor; from slice 3 the product pages pass the logged-in customer's id to Catalogue, and null for a visitor or staff. Nothing in Catalogue's answer depends on it until a customer's own holds count in milestone 5, so slice 3 only passes it along and no test can check it yet.

## MODULES

Pages is the Next.js App Router under src/app/, with its helpers in src/pages-support/.

| Module | File | Job | From |
| --- | --- | --- | --- |
| product list | src/app/page.tsx | The products on sale | Slice 2 |
| product page | src/app/products/[id]/page.tsx, src/app/products/[id]/add-to-cart-button.tsx and src/app/products/[id]/actions.ts | One product; Add to cart for a logged-in customer from slice 4 | Slice 2 |
| log in | src/app/login/page.tsx, src/app/login/login-form.tsx and src/app/login/actions.ts | The login page, its form and the server action that sets the login cookie | Slice 3 |
| site header | src/app/site-header.tsx, used by src/app/layout.tsx | The store's name on every page, who is logged in, and from slice 4 a Cart link for a logged-in customer (not staff, SYS-7) | Slice 3 |
| cart | src/app/cart/page.tsx | The customer's cart and the Check out button | Slice 4 |
| address step | src/app/checkout/page.tsx, src/app/checkout/address-form.tsx and src/app/checkout/actions.ts | The shipping address form | Slice 5 |
| review step | src/app/checkout/review/page.tsx, src/app/checkout/review/pay-form.tsx and src/app/checkout/review/actions.ts | The cart and address, and the Pay button | Slice 5 |
| confirmation | src/app/orders/[number]/page.tsx | The order and its status message | Slice 5 |
| notice endpoint | src/app/api/stripe/notices/route.ts | Stripe's payment notices (CON-2) | Slice 5 |
| who is asking | src/pages-support/who-is-asking.ts | The account behind the login cookie | Slice 3 |
| return to | src/pages-support/return-to.ts | Safe return path after login (SYS-42) | Slice 5 |
| address entry | src/pages-support/address-entry.ts | The Zod schema for the address and its messages (SYS-40) | Slice 5 |
| prefectures | src/pages-support/prefectures.ts | Japan's 47 prefectures in English, such as Yamanashi, in their usual order; the choice's labels and values are these names | Slice 5 |
| login cookie | src/pages-support/login-cookie.ts | The login cookie's options, by the pure function loginCookieOptions(publicAddress, endsAt) | Slice 3 |
| showing | src/pages-support/showing.ts | Prices like ¥2,400 (slice 2) and addresses like SYS-52's (slice 5) | Slice 2 |

## PUBLIC FUNCTIONS AND TYPES

Pages' public interface is its pages and the notice endpoint at these addresses; it offers no functions to other components.

| Address | Method | Who | What |
| --- | --- | --- | --- |
| / | GET | Everyone | Each product as exactly one link to its product page, named with its name, with its first picture, price and "N available" or "Out of stock" |
| /products/[id] | GET | Everyone | Name as the main heading, every picture in order, description, price, "N available" or "Out of stock", and from slice 4, only for a logged-in customer when product.available > 0 (SYS-13, SYS-7; visitor carts come in milestone 4), an "Add to cart" button adding 1; "Product not found." or "This product is no longer available." for Catalogue's refusals |
| /login | GET, POST | Visitors; a logged-in customer is sent to the product list | Email and Password fields and a "Log in" button; on success the product list |
| /cart | GET | Customers; until visitor carts come in milestone 4, a visitor is sent to /login | Main heading "Cart", each line, the subtotal, and a "Check out" button (`<form action="/checkout" method="get"><button type="submit">Check out</button></form>`) when the cart can check out |
| /checkout | GET, POST | Customers; when the cart can't check out, the cart opens instead (SYS-22) | Postcode, Prefecture (a choice of 47), City, Street address and Building and room, filled from the saved address, and "Continue" |
| /checkout/review | GET, POST | Customers | The cart and the address, and "Pay" |
| /orders/[number] | GET | The customer who placed it | The number as the main heading, a table of lines, "Total ¥N", the address and the status message |
| /api/stripe/notices | POST | Stripe | 200, 400 or 500 as CON-2 says |

```ts
import type { SavedAddress } from "@/accounts";
import type { ShippingAddress } from "@/orders";

function whoIsAsking(): Promise<AccountView | null>; // reads the login cookie, asks Accounts over CON-3; wrapped in React's cache(), so one request asks once
function viewerCustomerId(viewer: AccountView | null): string | null; // who-is-asking.ts: the customer's id for Catalogue, null for a visitor or staff
function safeReturnPath(raw: string | string[] | undefined): string; // return-to.ts: keeps a store-local path or returns "/"
function yen(amount: number): string;                   // 2400 -> "¥2,400", by Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" }), whose ¥ is U+00A5, not ja-JP's fullwidth ￥
function shownAddress(address: ShippingAddress | SavedAddress): string; // SYS-52's form
function loginCookieOptions(publicAddress: string, endsAt: Date): { httpOnly: true; sameSite: "lax"; path: "/"; secure: boolean; expires: Date };
const PREFECTURES: readonly string[]; // prefectures.ts: 47 prefectures in English
type AddressField = "postcode" | "prefecture" | "city" | "street" | "building";
type AddressFieldValues = Record<AddressField, string>;
type AddressFieldErrors = Partial<Record<AddressField, string>>;
type ParseAddressOutcome = { ok: true; address: ShippingAddress } | { ok: false; values: AddressFieldValues; errors: AddressFieldErrors };
function parseAddress(raw: Partial<Record<AddressField, unknown>>): ParseAddressOutcome; // address-entry.ts
```

## DATA

| Data | Where | Notes |
| --- | --- | --- |
| Login cookie | Cookie hcs_login: the token, HttpOnly, SameSite=Lax, Path /, ending at the login's end, and Secure whenever settings().publicAddress starts with https:// | Safari's engine drops Secure cookies on http://localhost, so local runs and system tests leave Secure off; the live store always sets it. A cookie whose token Accounts no longer knows is left in place, since a page can't change cookies; it ends at its own time or is replaced at the next login |
| Checkout address until Pay | The address step sends it to the review step's address as search parameters, and the review form sends it back with Pay in hidden fields | Never saved to the profile (SYS-23) |
| Return addresses | Success: PUBLIC_ADDRESS/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}, which Orders and Stripe fill in; leave: PUBLIC_ADDRESS/cart | |

## BEHAVIOR

- The work before every request, the reset check then ending due holds, has nothing to do until milestones 6 and 8, so the skeleton has none.
- next.config.ts turns on Cache Components, under which Next.js prerenders at build whatever doesn't wait for the request. Every page that reads the store's data therefore awaits connection() from next/server before reading, in a component inside a Suspense boundary, and uses no "use cache", so it is built at each request. Otherwise the build would read the database before its migrations run, since npm run build runs next build first, and would show counts frozen at build time. Each page.tsx is a thin shell that renders that component inside `<Suspense fallback={<p>Loading…</p>}>`; the product page passes its params promise down unawaited, and the component awaits params, then connection(), then calls Catalogue, since awaiting params outside the boundary would put request data in the prerendered shell. No page exports generateStaticParams.
- The product list shows each product as one link to /products/{id}, holding the name, the first picture, the price and "N available" or "Out of stock" at 0. The picture's alt text is empty, because the name in the same link already says what it shows, and a second name would make the link's name "Titanium Mug Titanium Mug". A product with no pictures shows no picture until the placeholder in milestone 3.
- The product page calls productForPage with the id from its address. It shows "Product not found." for "product-not-found" and "This product is no longer available." for "product-off-sale" as its main heading (SYS-13), answering 200, since SYS-13 asks only for the message, and otherwise the product. A single picture's alt text is the product's name, such as "Titanium Mug"; with several, each is the name, its place and the count, such as "Titanium Mug, picture 1 of 2".
- whoIsAsking reads hcs_login with cookies() from next/headers, answers null without asking Accounts when there is none, and otherwise answers with accountForToken's answer. A visitor whose cookie Accounts no longer knows is shown as a visitor, and logging in again replaces the cookie. Because it reads the request, every component that calls it sits inside a Suspense boundary, like the reads above.
- The site header, in the layout, shows the store's name, Hoshizora Camp Supply, as a link to the product list, and inside its own Suspense boundary, whose fallback is empty, "Logged in as Kenji Mori" with the account's name for a logged-in person (plus a "Cart" link to /cart when viewer.role === "customer", not for staff, SYS-7), or a "Log in" link to /login for a visitor (SYS-2). Logging out comes in milestone 2.
- The login page shows a "Log in" main heading and the form, in a component inside a Suspense boundary that first asks whoIsAsking, and sends a logged-in customer to the product list with redirect() (SYS-42). Sending staff to the staff overview comes in milestone 2, with the staff account and the overview. Since that redirect is decided after the page has started streaming, Next.js sends it in the stream, which the browser follows; SYS-42 asks only where the person ends up.
- The login form is a client component using React's useActionState with the server action logInFromForm in actions.ts. Its Email field is type email with autocomplete email, its Password field type password with autocomplete current-password, both labelled with those words, and the form has noValidate, so a badly formed email such as "jo@" reaches the store's own check and gets its message (SYS-2) instead of the browser's.
- logInFromForm reads email and password from the form data, taking anything that isn't text as empty, and calls Accounts' logIn. On success it sets the login cookie with (await cookies()).set and loginCookieOptions(settings().publicAddress, endsAt), then calls redirect("/"). On the refusal it returns the state { email, message: "The email or password is wrong." }, and the form shows the message and keeps the email typed, with the Password field empty: the password is never sent back to the browser (SYS-6). A failure such as the database being down propagates, and Next.js shows its error page.
- From slice 5, safeReturnPath(raw) returns raw only when it is a single text value starting with "/", does not start with "//", contains no "\r", "\n" or "\\", and parses against "http://store.invalid" with the same origin; otherwise it returns "/". /login awaits searchParams inside its Suspense boundary, passes safeReturnPath(next) in a hidden field to LoginForm, and logInFromForm redirects to safeReturnPath(next) on success. Customer pages (/checkout, /checkout/review and /orders/[number]) send visitors to /login?next=... (/checkout for both checkout steps per SYS-42, and the order path including ?session_id=... if present for confirmation), and treat repeated query parameters as absent.
- Add to cart on the product page uses the client component AddToCartButton (with React's useActionState) and the server action addToCartFromProduct in src/app/products/[id]/actions.ts. addToCartFromProduct checks whoIsAsking(): a visitor is sent to /login with redirect("/login"), and a non-customer returns { message: "This page is for customer accounts." }. Otherwise it calls Cart's addToCart(viewer.id, productId, 1): on success it calls redirect("/cart"), and on refusal it returns { message: "Only N available." } or { message: "This product is no longer available." }, which AddToCartButton shows on the product page.
- The cart page (src/app/cart/page.tsx) renders inside a Suspense boundary that awaits connection(), checks whoIsAsking() (sending a visitor to /login with redirect("/login"), and showing "This page is for customer accounts." for a non-customer), and calls Cart's customerCart(viewer.id). It shows the main heading "Cart", and "Your cart is empty." for an empty cart; otherwise it shows each line's name, current price with yen(), quantity, line total with yen(), and problem text when present ("Only N available.", "Out of stock.", or "No longer available."), the subtotal with yen(), and the "Check out" button only when canCheckOut is true.
- address-entry.ts checks the address with Zod 4 after trimming whitespace on each field: Postcode is required ("Enter a postcode."), must be 7 digits with an optional hyphen after the third ("A postcode has 7 digits, like 401-0301."), and is kept normalized as NNN-NNNN; Prefecture must be one of the 47 in PREFECTURES ("Choose a prefecture."); City is 1 to 100 characters ("Enter a city." or "City can be at most 100 characters."); Street address is 1 to 100 characters ("Enter a street address." or "Street address can be at most 100 characters."); Building and room is optional, up to 100 characters ("Building and room can be at most 100 characters."), and empty becomes null. parseAddress returns every field's first error at the same time along with the trimmed values (SYS-41).
- The address step (/checkout) renders inside a Suspense boundary that awaits connection(), awaits searchParams, checks whoIsAsking() (visitor goes to /login?next=%2Fcheckout, non-customer sees "This page is for customer accounts."), and calls Cart's customerCart(viewer.id) (if !cart.canCheckOut, redirect("/cart")). It shows the main heading "Shipping address" and AddressForm with fields labelled "Postcode", "Prefecture" (a choice of 47), "City", "Street address" and "Building and room", with no country entry, prefilled from searchParams (when returning from review) or viewer.savedAddress, and a "Continue" button. continueToReview checks whoIsAsking() (same visitor/non-customer guards), validates with parseAddress, returns { values, errors } when invalid so every wrong entry shows its message beside it with what was typed kept (SYS-40, SYS-41), and otherwise redirects to /checkout/review with the address as search parameters.
- The review step (/checkout/review) renders inside a Suspense boundary that awaits connection(), awaits searchParams, checks whoIsAsking() (visitor goes to /login?next=%2Fcheckout, non-customer sees "This page is for customer accounts."), calls Cart's customerCart(viewer.id) (if !cart.canCheckOut, redirect("/cart")), and parses the address from searchParams with parseAddress (if invalid, redirect("/checkout")). It shows the main heading "Review order", each line's name, quantity, price each with yen() and line total with yen(), "Total ¥N" (no shipping or tax line), shownAddress(address), links back to /checkout with the address search parameters and to /cart, and PayForm with the address in hidden fields and a "Pay" button. payFromReview checks whoIsAsking() (visitor goes to /login?next=%2Fcheckout, non-customer returns { message: "This page is for customer accounts." }), re-checks the address with parseAddress (ignoring any price or extra fields in the form; invalid redirects to /checkout), and calls Orders' startPaying with successAddress `${settings().publicAddress}/orders/{ORDER_NUMBER}?session_id={CHECKOUT_SESSION_ID}` and leaveAddress `${settings().publicAddress}/cart`. On success it redirects to paymentPageAddress (Next.js redirect from a Server Action sends the browser to Stripe's external URL); on "cart-cannot-be-bought" it redirects to /cart; on "payment-not-possible" it returns { message: "Payment isn't possible right now. Your cart is kept, so please try again later." }.
- The confirmation (/orders/[number]) renders inside a Suspense boundary that awaits connection(), awaits params and searchParams, checks whoIsAsking() (visitor goes to /login?next=... with the order path and session_id if present, non-customer sees "This page is for customer accounts."), and calls Orders' orderForCustomer(viewer.id, number, sessionId). It shows "Order not found." for the refusal; otherwise it shows order.number as the main heading, a table of lines (name, quantity, price with yen(), line total with yen()), "Total ¥N", shownAddress(order.shippingAddress), and order.statusMessage as its own paragraph.
- The notice endpoint (/api/stripe/notices) exports POST, which reads the raw text body with request.text() and the stripe-signature header, returns 400 if the signature is missing or empty, and calls Orders' acceptPaymentNotice(body, signature): 200 when ok is true, 400 for "not-stripe", and any unexpected failure propagates so Next.js logs it and answers 500.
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
| login cookie | An https:// address gives a Secure cookie and http://localhost:3100 doesn't; both are HttpOnly, SameSite=Lax, Path / and end at the login's end | Slice 3 |
| prefectures | There are exactly 47 prefectures, with no duplicates | Slice 5 |
| return to | "/checkout" and "/orders/HCS-2A3B4C?session_id=cs_1" are kept; "https://evil.example", "//evil.example", "/\evil.example", and empty become "/" | Slice 5 |
| return to | A repeated query parameter (array) becomes "/" instead of throwing | Slice 5 |

The pages themselves are checked by the system tests. SYS-2's come in milestone 2, since their checks need registration and the staff overview, so in slice 3 Accounts' side of login is checked by the CON-3 and CON-17 cases, the login cookie's Secure mark by SYS-53's live test after the redeploy, and the pages by hand with npm run dev: logging in as the demo customer opens the product list and the header shows "Logged in as Kenji Mori"; opening /login again goes to the product list; in a new private window, the demo email with a wrong password shows "The email or password is wrong." with the email kept and the Password field empty, and "jo@" shows the same message; and the login cookie is HttpOnly and SameSite=Lax in the browser's developer tools.

In slice 4, SYS-15 and SYS-17's system tests come in milestone 4, so the cart pages are checked by hand with npm run dev: as a visitor, /cart goes to /login and the Titanium Mug page has no "Add to cart" button; logged in as the demo customer, the header has a "Cart" link, /cart shows "Your cart is empty." with no "Check out" button, clicking "Add to cart" on Titanium Mug opens /cart with 1 Titanium Mug at ¥2,400 and the "Check out" button, adding again makes it 2 at ¥4,800, and adding past 10 stays on the product page showing "Only 10 available."
