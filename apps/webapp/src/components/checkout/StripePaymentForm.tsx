import { useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { Button } from '@/components/ui/button';

const stripePromise: Promise<Stripe | null> = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);

interface StripePaymentFormProps {
  clientSecret: string;
  amountCents: number;
  onSuccess: () => void;
  onBack: () => void;
}

export function StripePaymentForm({ clientSecret, amountCents, onSuccess, onBack }: StripePaymentFormProps) {
  if (!stripePromise) {
    return (
      <div className="text-center text-muted-foreground p-8">
        Stripe ist nicht konfiguriert (VITE_STRIPE_PUBLISHABLE_KEY fehlt).
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret, appearance: { theme: 'stripe' } }}>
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
