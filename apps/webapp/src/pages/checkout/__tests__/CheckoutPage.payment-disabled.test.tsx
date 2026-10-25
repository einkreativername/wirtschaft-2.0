import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mutate = vi.hoisted(() => vi.fn());

vi.mock('@/lib/cart', () => ({
  useCart: () => ({
    data: {
      cart: { id: 1, status: 'ACTIVE' },
      items: [
        {
          id: 1,
          productId: 1,
          productName: 'Apfel',
          quantity: 1,
          unitPriceCents: 1000,
          groupId: 1,
        },
      ],
      totalCents: 1000,
    },
    isLoading: false,
  }),
  useCheckout: () => ({ mutate, isPending: false }),
}));

vi.mock('@/components/checkout/StripePaymentForm', () => ({
  isStripePublishableKeyConfigured: () => false,
  StripePaymentForm: () => null,
}));

import { CheckoutPage } from '../CheckoutPage';

describe('CheckoutPage without Stripe', () => {
  it('does not offer a payment button and does not call checkout', () => {
    render(
      <MemoryRouter>
        <CheckoutPage />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('checkout-payment-unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('checkout-continue')).not.toBeInTheDocument();
    fireEvent.submit(screen.getByTestId('checkout-address-form'));
    expect(mutate).not.toHaveBeenCalled();
  });
});
