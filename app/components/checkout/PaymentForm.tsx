import { FormEvent } from 'react';
import {
  PaymentElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';

interface Props {
  orderId: string;
  isConfirming: boolean;
  errorMessage: string | null;
  onSubmit: (stripe: ReturnType<typeof useStripe>, elements: ReturnType<typeof useElements>) => void;
}

export function PaymentForm({ orderId, isConfirming, errorMessage, onSubmit }: Props) {
  const stripe   = useStripe();
  const elements = useElements();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    onSubmit(stripe, elements);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Stripe's own UI component — renders card, Apple Pay, etc. */}
      <PaymentElement
        options={{
          layout: 'tabs',
          wallets: { applePay: 'auto', googlePay: 'auto' },
        }}
      />

      {errorMessage && (
        <p className="rounded bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <p className="text-xs text-stone-400">
        Order reference: <span className="font-mono">{orderId}</span>
      </p>

      <button
        type="submit"
        disabled={!stripe || isConfirming}
        className={[
          'w-full rounded py-3.5 text-sm font-semibold tracking-wider uppercase transition-all',
          isConfirming || !stripe
            ? 'cursor-not-allowed bg-stone-300 text-stone-500'
            : 'bg-stone-900 text-white hover:bg-stone-700 active:scale-[0.99]',
        ].join(' ')}
      >
        {isConfirming ? 'Processing…' : 'Confirm Payment'}
      </button>
    </form>
  );
}