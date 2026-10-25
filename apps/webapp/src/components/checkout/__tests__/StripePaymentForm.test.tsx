import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StripePaymentForm } from '../StripePaymentForm';

describe('StripePaymentForm without a publishable key', () => {
  it('disables payment without a pay button or an error', () => {
    const onBack = vi.fn();
    render(
      <StripePaymentForm
        clientSecret="pi_secret"
        amountCents={1250}
        onSuccess={vi.fn()}
        onBack={onBack}
      />,
    );
    expect(screen.getByTestId('stripe-unavailable')).toBeInTheDocument();
    expect(screen.getByText(/nicht eingerichtet/)).toBeInTheDocument();
    expect(screen.queryByTestId('pay-button')).not.toBeInTheDocument();
    expect(screen.queryByTestId('payment-error')).not.toBeInTheDocument();
    expect(screen.queryByText(/VITE_STRIPE/)).not.toBeInTheDocument();
  });
});
