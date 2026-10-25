import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OrdersEmpty } from '../orders/OrdersEmpty';
import { CartEmpty } from '../cart/CartEmpty';
import { MessagesEmpty } from '../messages/MessagesEmpty';
import { FavoritesEmpty } from '../favorites/FavoritesEmpty';
import { SearchEmpty } from '../products/SearchEmpty';

function renderWithRouter(ui: React.ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('View-Specific Empty States (W13-3)', () => {
  it('OrdersEmpty shows friendly title + discover CTA', () => {
    renderWithRouter(<OrdersEmpty />);
    expect(screen.getByText(/noch keine Bestellungen/i)).toBeInTheDocument();
    expect(screen.getByTestId('orders-empty')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Jetzt entdecken/ })).toHaveAttribute('href', '/discover');
  });

  it('CartEmpty shows friendly title + discover CTA', () => {
    renderWithRouter(<CartEmpty />);
    expect(screen.getByText(/Warenkorb ist leer/i)).toBeInTheDocument();
    expect(screen.getByTestId('cart-empty')).toBeInTheDocument();
  });

  it('MessagesEmpty uses legacy testId "threads-empty" for backward compat', () => {
    renderWithRouter(<MessagesEmpty />);
    expect(screen.getByTestId('threads-empty')).toBeInTheDocument();
  });

  it('FavoritesEmpty has favorites-empty testId', () => {
    renderWithRouter(<FavoritesEmpty />);
    expect(screen.getByTestId('favorites-empty')).toBeInTheDocument();
  });

  it('SearchEmpty shows query in title', () => {
    renderWithRouter(<SearchEmpty query="Äpfel" />);
    expect(screen.getByText(/Äpfel/)).toBeInTheDocument();
  });

  it('SearchEmpty shows generic title when no query', () => {
    renderWithRouter(<SearchEmpty />);
    expect(screen.getByText(/Keine Ergebnisse gefunden/)).toBeInTheDocument();
  });
});
