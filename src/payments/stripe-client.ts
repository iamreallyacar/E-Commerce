import Stripe from "stripe";
import { settings } from "@/environment";

const STRIPE_TIMEOUT_MS = 10_000;

let cachedClient: Stripe | null = null;

export function stripeClient(): Stripe {
  if (cachedClient === null) {
    cachedClient = new Stripe(settings().stripeSecretKey, {
      timeout: STRIPE_TIMEOUT_MS,
      maxNetworkRetries: 0,
    });
  }
  return cachedClient;
}
