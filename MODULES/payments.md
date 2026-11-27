# Payments

Module design for the Payments component in [ARCHITECTURE.md](../ARCHITECTURE.md#payments): talking to Stripe. Written in milestone 1 for opening a payment page, reading its state and verifying notices; ending a payment page comes in milestone 5, and the Stripe API address setting for the stand-in in milestone 5.

## MODULES

| Module | File | Job |
| --- | --- | --- |
| stripe client | src/payments/stripe-client.ts | The Stripe client with the key and the 10-second time limit |
| payment pages | src/payments/payment-pages.ts | Opening a payment page and reading its state |
| session expiry | src/payments/session-expiry.ts | The expiry given to Stripe, by the pure function sessionExpiry(endsAt, createdAt) |
| notices | src/payments/notices.ts | Verifying and reading a payment notice |

The public functions are exported from src/payments/index.ts.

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

- The Stripe client uses STRIPE_SECRET_KEY from Environment, a timeout of 10,000 ms and no automatic retries, so each call takes at most one 10-second time limit (Holding the last unit in Design rules).
- openPaymentPage creates a Checkout Session in payment mode, in jpy, with one line item per order line at its price as a zero-decimal amount, client_reference_id and metadata order_number set to the order number, the given success and leave addresses, Adaptive Pricing turned off so customers pay in yen, and expires_at from session expiry. It returns the session id as the reference and its url as the address.
- Session expiry is the later of endsAt and now() plus 30 minutes 30 seconds, in whole seconds, rounded up (Payment page end in Design rules).
- readPaymentPageState reads the session and returns its status.
- Any Stripe error, and no answer within the time limit, becomes the refusal "stripe-unavailable", with Stripe's message as detail for the log.
- verifyNotice checks the signature with webhookSecret, which defaults to STRIPE_WEBHOOK_SECRET from Environment and is given by the unit tests, and Stripe's default tolerance of 5 minutes. A signature that can't be verified is refused as "not-stripe". A verified checkout.session.completed notice with payment_status paid and an order number is "order-paid"; every other verified notice is "other" (Payment notices in Design rules).

## UNIT TESTS

| Module | Behavior |
| --- | --- |
| session expiry | An end 30 minutes after now gives an expiry 30 minutes 30 seconds after now |
| session expiry | An end 40 minutes after now gives that end |
| session expiry | An end at a fraction of a second is rounded up to the next whole second |
| notices | A body signed with the webhook secret for a paid checkout.session.completed is order-paid with its order number and session id |
| notices | A completed session with payment_status unpaid, and another event type, are other |
| notices | A wrong signature and a body changed after signing are refused as not-stripe |

The notices tests sign their bodies with Stripe's own test-header helper. Opening and reading pages is covered by the CON-12 and CON-14 integration tests against the Stripe sandbox.
