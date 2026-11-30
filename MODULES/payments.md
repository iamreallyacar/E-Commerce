# Payments

Module design for the Payments component in [ARCHITECTURE.md](../ARCHITECTURE.md#payments): talking to Stripe. Written in milestone 1 for opening a payment page, reading its state and verifying notices; ending a payment page comes in milestone 5, and the Stripe API address setting for the stand-in in milestone 5.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| stripe client | src/payments/stripe-client.ts | The Stripe client with the key and the 10-second time limit |
| payment pages | src/payments/payment-pages.ts | Opening a payment page and reading its state |
| session expiry | src/payments/session-expiry.ts | The expiry given to Stripe, by the pure function sessionExpiry(endsAt, createdAt) |
| notices | src/payments/notices.ts | Verifying and reading a payment notice |

The public functions are exported from src/payments/index.ts: openPaymentPage, readPaymentPageState, verifyNotice, PaymentPageRequest, StripeRefusal and VerifiedNotice. sessionExpiry is exported from src/payments/session-expiry.ts for payment-pages.ts and its unit test, not from index.ts.

## PUBLIC FUNCTIONS AND TYPES

```ts
interface PaymentPageRequest {
  orderNumber: string;
  lines: { name: string; quantity: number; price: number }[]; // whole yen
  total: number;
  endsAt: Date;
  successAddress: string; // may contain {CHECKOUT_SESSION_ID}, which Stripe fills in
  leaveAddress: string;
}
type StripeRefusal = { ok: false; refusal: "stripe-unavailable"; detail: string };

function openPaymentPage(request: PaymentPageRequest): Promise<{ ok: true; reference: string; address: string } | StripeRefusal>; // CON-12
function readPaymentPageState(reference: string): Promise<{ ok: true; state: "open" | "complete" | "expired" } | StripeRefusal>; // CON-12

type VerifiedNotice = { kind: "order-paid"; orderNumber: string; reference: string } | { kind: "other" };
function sessionExpiry(endsAt: Date, createdAt: Date): number; // Unix seconds; pure, exported for its unit test
function verifyNotice(body: string, signature: string, webhookSecret?: string): { ok: true; notice: VerifiedNotice } | { ok: false; refusal: "not-stripe" }; // CON-12
```

## DATA

Payments owns no stored data.

## BEHAVIOR

- The Stripe client uses STRIPE_SECRET_KEY from Environment, a timeout of 10,000 ms and no automatic retries, so each call takes at most one 10-second time limit (Holding the last unit in Design rules). It is created lazily on first call, never at module import, so builds and unit tests without settings don't fail.
- openPaymentPage throws if request.lines is empty or if the sum of line.price * line.quantity does not equal request.total. It creates a Checkout Session in payment mode, in currency "jpy", with one line item per order line (price_data: { currency: "jpy", unit_amount: line.price, product_data: { name: line.name } }, quantity: line.quantity), client_reference_id and metadata order_number set to the order number, success_url and cancel_url from request.successAddress and request.leaveAddress, adaptive_pricing: { enabled: false } so customers pay in yen, and expires_at from sessionExpiry(request.endsAt, now()). If session.url is null, it returns { ok: false, refusal: "stripe-unavailable", detail: "Stripe returned a Checkout Session with no url" }; otherwise it returns { ok: true, reference: session.id, address: session.url }.
- Session expiry is the later of endsAt and createdAt plus 30 minutes 30 seconds, in whole seconds, rounded up (Payment page end in Design rules).
- readPaymentPageState calls stripe.checkout.sessions.retrieve(reference); if session.status is null it returns "stripe-unavailable", and otherwise { ok: true, state: session.status }.
- Any Stripe error, and no answer within the time limit, becomes the refusal "stripe-unavailable", with Stripe's message as detail for the log.
- verifyNotice uses Stripe.webhooks.constructEvent(body, signature, secret) (static helper, so unit tests passing webhookSecret need no Stripe client or settings). When webhookSecret is omitted, it reads settings().stripeWebhookSecret. An empty signature or a signature verification error returns { ok: false, refusal: "not-stripe" }. For event.type === "checkout.session.completed", if session.payment_status === "paid" and orderNumber (from session.client_reference_id ?? session.metadata?.order_number) is a non-empty string, it returns { ok: true, notice: { kind: "order-paid", orderNumber, reference: session.id } }; every other verified notice returns { ok: true, notice: { kind: "other" } } (Payment notices in Design rules).

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| session expiry | An end 30 minutes after now gives an expiry 30 minutes 30 seconds after now |
| session expiry | An end 40 minutes after now gives that end |
| session expiry | An end at a fraction of a second is rounded up to the next whole second |
| notices | A body signed with the webhook secret for a paid checkout.session.completed is order-paid with its order number and session id |
| notices | A completed session with payment_status unpaid, and another event type, are other |
| notices | A wrong signature and a body changed after signing are refused as not-stripe |

The notices tests sign their bodies with Stripe.webhooks.generateTestHeaderString. Opening and reading pages, Stripe errors and notice verification are covered by the CON-12 and CON-14 integration tests against the real Stripe sandbox, using INTEGRATION_TEST_WEBHOOK_SECRET from tests/support/integration-settings.ts for notices.
