import { useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';

function readStripePublishableKey(): string {
  const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

/** Leer lassen deaktiviert die Zahlung im UI. Kein loadStripe-Aufruf, kein Fehler. */
export function isStripePublishableKeyConfigured(): boolean {
  return readStripePublishableKey().length > 0;
}

let stripePromise: Promise<Stripe | null> | null = null;

function getStripePromise(): Promise<Stripe | null> | null {
  const key = readStripePublishableKey();
  if (!key) return null;
  stripePromise ??= loadStripe(key);
  return stripePromise;
}

interface StripePaymentFormProps {
  clientSecret: string;
  amountCents: number;
  onSuccess: () => void;
  onBack: () => void;
}

export function StripePaymentForm({ clientSecret, amountCents, onSuccess, onBack }: StripePaymentFormProps) {
  const stripe = getStripePromise();
  if (!stripe) {
    return (
      <div className="space-y-4 text-center" data-testid="stripe-unavailable">
        <p className="text-muted-foreground" role="status">
          Online-Zahlung ist in dieser Umgebung nicht eingerichtet.
        </p>
        <Button type="button" variant="outline" onClick={onBack}>
          Zurück
        </Button>
      </div>
    );
  }

  return (
    <Elements stripe={stripe} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
      <InnerForm amountCents={amountCents} onSuccess={onSuccess} onBack={onBack} />
    </Elements>
  );
}

function InnerForm({ amountCents, onSuccess, onBack }: Omit<StripePaymentFormProps, 'clientSecret'>) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setProcessing(true);
    setError(null);

    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: { return_url: `${window.location.origin}/orders` },
    });

    if (stripeError) {
      setError(stripeError.message ?? 'Zahlung fehlgeschlagen');
      setProcessing(false);
      return;
    }
    if (paymentIntent?.status === 'succeeded') {
      onSuccess();
    } else {
      setError(`Unerwarteter Status: ${paymentIntent?.status}`);
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" data-testid="stripe-payment-form">
      <PaymentElement />
      {error && (
        <p className="text-destructive text-sm" data-testid="payment-error">
          <span className="material-symbols-outlined text-sm align-middle mr-1">error</span>
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={processing}>
          Zurück
        </Button>
        <Button type="submit" disabled={!stripe || processing} data-testid="pay-button" className="flex-1">
          {(amountCents / 100).toFixed(2)} € zahlen
        </Button>
      </div>
    </form>
  );
}
