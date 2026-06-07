import { useState, useCallback } from 'react';
import { Stripe, StripeElements } from '@stripe/stripe-js';
import { api } from '../lib/api';
import { CartItem, ShippingAddress } from '../lib/types';

type CheckoutStatus =
  | 'idle'
  | 'reserving'     // POST /orders/initiate in progress
  | 'payment'       // Stripe Elements rendered, waiting for user
  | 'confirming'    // stripe.confirmPayment in progress
  | 'success'
  | 'error';

interface CheckoutState {
  status: CheckoutStatus;
  orderId: string | null;
  clientSecret: string | null;
  errorMessage: string | null;
}

const INITIAL_STATE: CheckoutState = {
  status: 'idle',
  orderId: null,
  clientSecret: null,
  errorMessage: null,
};

export function useCheckout() {
  const [state, setState] = useState<CheckoutState>(INITIAL_STATE);

  // ── Phase 1: Reserve stock + get clientSecret ─────────────────────────
  const initiateCheckout = useCallback(async (
    items: CartItem[],
    customer: { email: string; name: string },
    shippingAddress: ShippingAddress,
  ) => {
    setState((s) => ({ ...s, status: 'reserving', errorMessage: null }));

    try {
      const response = await api.orders.initiate({
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        customerEmail: customer.email,
        customerName:  customer.name,
        shippingAddress,
      });

      setState({
        status:       'payment',
        orderId:      response.data.orderId,
        clientSecret: response.data.clientSecret,
        errorMessage: null,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not reserve items.';
      setState((s) => ({ ...s, status: 'error', errorMessage: message }));
    }
  }, []);

  // ── Phase 2: Confirm payment with Stripe ─────────────────────────────
  const confirmPayment = useCallback(async (
    stripe: Stripe,
    elements: StripeElements,
    returnUrl: string,
  ) => {
    setState((s) => ({ ...s, status: 'confirming', errorMessage: null }));

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
    });

    // If we reach here, confirmPayment failed (success redirects the page)
    if (error) {
      setState((s) => ({
        ...s,
        status: 'error',
        // error.message is always user-friendly from Stripe
        errorMessage: error.message ?? 'Payment failed. Please try again.',
      }));
    }
  }, []);

  const reset = useCallback(() => setState(INITIAL_STATE), []);

  return { state, initiateCheckout, confirmPayment, reset };
}