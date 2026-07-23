# Welle 5 Plan 04: Cart + Checkout + Stripe

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 2 Tage
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Cart (Multi-Producer, Zustand+localStorage) + Checkout (Stripe PaymentElement).

## Architecture

```
src/stores/
├── cart-store.ts        # Zustand-Store mit localStorage-Persist
├── checkout-store.ts    # Checkout-State (Billing, Slot, etc.)

src/pages/consumer/
├── CartPage.tsx
├── CheckoutPage.tsx
└── OrderSuccessPage.tsx

src/components/checkout/
├── CartItem.tsx
├── ProducerGroup.tsx
├── StripePaymentForm.tsx
├── BillingAddressForm.tsx
└── PickupSlotSelector.tsx
```

## Task 1: cart-store (Zustand + localStorage)

**Files:**
- Create: `src/stores/cart-store.ts`
- Create: `src/stores/__tests__/cart-store.test.ts`

**cart-store.ts (Skizze — wie 1.0, aber optimiert):**
```typescript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  quantity: number;
  producerId: string;
  producerName: string;
  maxQuantity: number;
}

export interface ProducerGroup {
  producerId: string;
  producerName: string;
  items: CartItem[];
  pickupLocationId?: string;
  pickupSlotId?: string;
}

interface CartState {
  items: CartItem[];
  pickupLocationId: string | null;
  pickupSlotId: string | null;
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  getGroups: () => ProducerGroup[];
  getTotalCents: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      pickupLocationId: null,
      pickupSlotId: null,

      addItem: (item) => set((state) => {
        const existing = state.items.find((i) => i.productId === item.productId);
        if (existing) {
          return {
            items: state.items.map((i) =>
              i.productId === item.productId
                ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.maxQuantity) }
                : i
            ),
          };
        }
        return { items: [...state.items, item] };
      }),

      removeItem: (productId) => set((state) => ({
        items: state.items.filter((i) => i.productId !== productId),
      })),

      updateQuantity: (productId, quantity) => set((state) => ({
        items: state.items
          .map((i) => i.productId === productId ? { ...i, quantity: Math.max(0, Math.min(quantity, i.maxQuantity)) } : i)
          .filter((i) => i.quantity > 0),
      })),

      clear: () => set({ items: [], pickupLocationId: null, pickupSlotId: null }),

      getGroups: () => {
        const groups = new Map<string, ProducerGroup>();
        for (const item of get().items) {
          if (!groups.has(item.producerId)) {
            groups.set(item.producerId, { producerId: item.producerId, producerName: item.producerName, items: [] });
          }
          groups.get(item.producerId)!.items.push(item);
        }
        return Array.from(groups.values());
      },

      getTotalCents: () => {
        return get().items.reduce((sum, i) => sum + i.price * 100 * i.quantity, 0);
      },
    }),
    { name: 'wirtschaft.cart' }
  )
);
```

**Tests:**
- addItem: adds new item
- addItem: increments quantity if exists
- addItem: respects maxQuantity
- removeItem: removes from list
- updateQuantity: updates and removes if 0
- getGroups: groups by producerId
- getTotalCents: sums all items
- Persists to localStorage

## Task 2: CartPage

**Files:**
- Create: `src/pages/consumer/CartPage.tsx`
- Create: `src/pages/consumer/__tests__/CartPage.test.tsx`
- Create: `src/components/cart/CartItemRow.tsx`
- Create: `src/components/cart/ProducerGroupCard.tsx`

**CartPage.tsx (Skizze):**
```tsx
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/stores/cart-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Trash2, Plus, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { items, getGroups, getTotalCents, updateQuantity, removeItem, clear } = useCart();
  const groups = getGroups();
  const totalCents = getTotalCents();
  const platformFeeCents = Math.round(totalCents * 0.05); // 5%

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">{t('cart.empty')}</h1>
        <Button onClick={() => navigate('/consumer/products')}>{t('cart.continueShopping')}</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">{t('cart.title')}</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {groups.map((group) => (
            <Card key={group.producerId}>
              <CardContent className="p-4">
                <h2 className="font-semibold text-lg mb-3">{group.producerName}</h2>
                {group.items.map((item) => (
                  <div key={item.productId} className="flex items-center gap-4 py-2">
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-gray-600">{item.price.toFixed(2)} € / {item.unit}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="icon" variant="outline" onClick={() => updateQuantity(item.productId, item.quantity - 1)}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-12 text-center">{item.quantity} {item.unit}</span>
                      <Button size="icon" variant="outline" onClick={() => updateQuantity(item.productId, item.quantity + 1)}>
                        <Plus className="h-3 w-3" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => removeItem(item.productId)}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                    <p className="font-semibold w-24 text-right">
                      {(item.price * item.quantity).toFixed(2)} €
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <aside>
          <Card>
            <CardContent className="p-4 space-y-2">
              <h2 className="font-semibold text-lg mb-3">{t('cart.summary')}</h2>
              <div className="flex justify-between">
                <span>Zwischensumme</span>
                <span>{(totalCents / 100).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Plattform-Gebühr (5%)</span>
                <span>{(platformFeeCents / 100).toFixed(2)} €</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-lg">
                <span>Gesamt</span>
                <span>{((totalCents + platformFeeCents) / 100).toFixed(2)} €</span>
              </div>
              <Button className="w-full mt-4" onClick={() => navigate('/consumer/checkout')}>
                {t('cart.checkout')}
              </Button>
              <Button variant="ghost" className="w-full" onClick={clear}>
                {t('cart.clear')}
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
```

**Tests:**
- Empty cart: shows empty state
- Cart with items: shows producer groups
- Quantity update: triggers store update
- Remove item: removes from list
- Total calculation: correct

## Task 3: CheckoutPage mit Stripe

**Files:**
- Create: `src/pages/consumer/CheckoutPage.tsx`
- Create: `src/components/checkout/StripePaymentForm.tsx`
- Create: `src/components/checkout/BillingAddressForm.tsx`

**CheckoutPage.tsx (Skizze):**
```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/stores/cart-store';
import { useCreateOrder } from '@/lib/queries/order';
import { StripePaymentForm } from '@/components/checkout/StripePaymentForm';
import { BillingAddressForm } from '@/components/checkout/BillingAddressForm';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useTranslation } from 'react-i18next';

export function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { getGroups, getTotalCents, clear } = useCart();
  const [step, setStep] = useState<'address' | 'payment' | 'success'>('address');
  const [billingAddress, setBillingAddress] = useState(null);
  const { mutate: createOrder, isPending, data: orderResult } = useCreateOrder();

  const groups = getGroups();
  const totalCents = getTotalCents();

  const handleAddressSubmit = (address: any) => {
    setBillingAddress(address);
    setStep('payment');
  };

  const handlePayment = async (paymentMethod: any) => {
    const orderInput = {
      producerGroups: groups.map((g) => ({
        producerId: g.producerId,
        producerName: g.producerName,
        items: g.items.map((i) => ({ productId: i.productId, productName: i.name, quantity: i.quantity, unitPrice: i.price, totalPrice: i.price * i.quantity, pickupLocationId: g.pickupLocationId, pickupDate: g.pickupSlotId })),
        subtotal: g.items.reduce((s, i) => s + i.price * i.quantity, 0),
        pickupLocationId: g.pickupLocationId,
        pickupDate: g.pickupSlotId,
      })),
      billingAddress,
      totalAmount: totalCents / 100,
    };
    createOrder(orderInput, {
      onSuccess: (result) => {
        setStep('success');
        clear();
        setTimeout(() => navigate(`/consumer/orders/${result.orderId}`), 2000);
      },
    });
  };

  if (step === 'address') {
    return <BillingAddressForm onSubmit={handleAddressSubmit} initial={billingAddress} />;
  }
  if (step === 'payment') {
    return (
      <StripePaymentForm
        amount={totalCents / 100}
        onPayment={handlePayment}
        onBack={() => setStep('address')}
        isProcessing={isPending}
      />
    );
  }
  return <OrderSuccessPage orderId={orderResult?.orderId} />;
}
```

**StripePaymentForm.tsx (Skizze — ohne Server-Calls, da Order-Creation vorher passiert):**
```tsx
import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Button } from '@/components/ui/button';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY!);

interface StripePaymentFormProps {
  amount: number;
  onPayment: (paymentMethod: any) => Promise<void>;
  onBack: () => void;
  isProcessing: boolean;
}

export function StripePaymentForm({ amount, onPayment, onBack, isProcessing }: StripePaymentFormProps) {
  // Note: clientSecret comes from order-creation response
  return (
    <Elements stripe={stripePromise} options={{ /* ... */ }}>
      <PaymentForm amount={amount} onPayment={onPayment} onBack={onBack} isProcessing={isProcessing} />
    </Elements>
  );
}

function PaymentForm({ ... }: any) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    // Note: in WIRtschaft 2.0 flow, we already created the order with intent
    // Here we'd confirm payment or use saved payment-method
    setError('Zahlung wird verarbeitet...');
    await onPayment(/* paymentMethod */);
  };

  return (
    <form onSubmit={handleSubmit}>
      <PaymentElement />
      {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
      <div className="flex gap-2 mt-4">
        <Button type="button" variant="outline" onClick={onBack}>Zurück</Button>
        <Button type="submit" disabled={isProcessing}>{amount.toFixed(2)} € zahlen</Button>
      </div>
    </form>
  );
}
```

**Tests:**
- CheckoutPage: shows address form first
- BillingAddressForm: validates email + required fields
- StripePaymentForm: shows PaymentElement
- Order success: navigates to order detail
- Cart cleared after success

## Definition of Done

- [ ] cart-store mit localStorage-Persistenz
- [ ] CartPage mit Producer-Groups + Quantity-Edit
- [ ] CheckoutPage mit Multi-Step (Address → Payment → Success)
- [ ] Stripe PaymentElement integriert
- [ ] Order-Creation löst Stripe-Intent aus
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
