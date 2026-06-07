import { loadStripe, Stripe } from '@stripe/stripe-js';

// Module-level singleton — loadStripe is called once,
// subsequent calls return the cached Promise
let stripePromise: Promise<Stripe | null>;

export function getStripe(): Promise<Stripe | null> {
  if (!stripePromise) {
    stripePromise = loadStripe(
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
    );
  }
  return stripePromise;
}