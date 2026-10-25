import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart, useCheckout, type BillingAddress, type CheckoutResult } from '@/lib/cart';
import { StripePaymentForm, isStripePublishableKeyConfigured } from '@/components/checkout/StripePaymentForm';
import { ApiError } from '@/lib/api';
import { getHumanErrorMessage } from '@/lib/errorMessages';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { motion, AnimatePresence } from 'motion/react';

type Step = 'address' | 'payment' | 'success';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { data: cartData, isLoading: cartLoading } = useCart();
  const checkout = useCheckout();

  const [step, setStep] = useState<Step>('address');
  const [billingAddress, setBillingAddress] = useState<BillingAddress>({
    name: '',
    street: '',
    city: '',
    zip: '',
    country: 'DE',
  });
  const [orderId, setOrderId] = useState<number | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [paymentsUnavailable, setPaymentsUnavailable] = useState(!isStripePublishableKeyConfigured());
  const [formError, setFormError] = useState<string | null>(null);

  if (cartLoading) {
    return <div className="container py-8"><Skeleton className="h-96" /></div>;
  }

  const items = cartData?.items ?? [];
  const subtotalCents = cartData?.totalCents ?? 0;
  const platformFeeCents = Math.round(subtotalCents * 0.05);
  const totalCents = subtotalCents + platformFeeCents;

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">Kein Warenkorb</h1>
        <Button onClick={() => navigate('/discover')}>Jetzt entdecken</Button>
      </div>
    );
  }

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (paymentsUnavailable) return;
    setFormError(null);
    setStep('payment');
    // Trigger checkout to get PaymentIntent-ClientSecret
    checkout.mutate(
      { billingAddress },
      {
        onSuccess: (result: CheckoutResult) => {
          setOrderId(result.order.id);
          setClientSecret(result.paymentIntentClientSecret);
        },
        onError: (err: unknown) => {
          if (err instanceof ApiError && (err.code === 'PAYMENTS_UNAVAILABLE' || err.status === 503)) {
            setPaymentsUnavailable(true);
            setFormError(null);
            setStep('address');
            return;
          }
          setFormError(getHumanErrorMessage(err).description);
          setStep('address');
        },
      }
    );
  };

  const handlePaymentSuccess = () => {
    setStep('success');
    setTimeout(() => navigate(`/orders/${orderId}`), 2000);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <h1 className="text-3xl font-bold mb-6">Checkout</h1>

      <AnimatePresence mode="wait">
        {step === 'address' && (
          <motion.div
            key="address"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Rechnungsadresse</h2>
                <form onSubmit={handleAddressSubmit} className="space-y-4" data-testid="checkout-address-form">
                  <div>
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      data-testid="checkout-name"
                      required
                      value={billingAddress.name}
                      onChange={(e) => setBillingAddress({ ...billingAddress, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="street">Straße + Hausnummer</Label>
                    <Input
                      id="street"
                      data-testid="checkout-street"
                      required
                      value={billingAddress.street}
                      onChange={(e) => setBillingAddress({ ...billingAddress, street: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="zip">PLZ</Label>
                      <Input
                        id="zip"
                        data-testid="checkout-zip"
                        required
                        value={billingAddress.zip}
                        onChange={(e) => setBillingAddress({ ...billingAddress, zip: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="city">Stadt</Label>
                      <Input
                        id="city"
                        data-testid="checkout-city"
                        required
                        value={billingAddress.city}
                        onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })}
                      />
                    </div>
                  </div>
                  {paymentsUnavailable ? (
                    <p className="text-sm text-muted-foreground" role="status" data-testid="checkout-payment-unavailable">
                      Online-Zahlung ist in dieser Umgebung nicht eingerichtet. Eine Bestellung kann gerade nicht abgeschlossen werden.
                    </p>
                  ) : (
                    <Button type="submit" className="w-full" disabled={checkout.isPending} data-testid="checkout-continue">
                      {checkout.isPending ? 'Wird geladen…' : 'Weiter zur Zahlung'}
                    </Button>
                  )}
                  {formError ? (
                    <p className="text-sm text-destructive" role="alert" data-testid="checkout-error">
                      {formError}
                    </p>
                  ) : null}
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === 'payment' && clientSecret && (
          <motion.div
            key="payment"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Zahlung</h2>
                <div className="mb-4 text-sm text-muted-foreground">
                  Gesamt: <span className="font-semibold text-foreground">{(totalCents / 100).toFixed(2)} €</span>
                </div>
                <StripePaymentForm
                  clientSecret={clientSecret}
                  amountCents={totalCents}
                  onSuccess={handlePaymentSuccess}
                  onBack={() => setStep('address')}
                />
              </CardContent>
            </Card>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <span className="material-symbols-outlined text-7xl mb-4 text-primary block">check_circle</span>
            <h1 className="text-3xl font-bold mb-2">Vielen Dank!</h1>
            <p className="text-muted-foreground">Deine Bestellung wurde erfolgreich aufgegeben.</p>
            <p className="text-sm text-muted-foreground mt-2">Du wirst zur Bestellung weitergeleitet…</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
