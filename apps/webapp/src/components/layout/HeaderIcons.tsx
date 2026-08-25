/**
 * Header-Icons mit Counter (W12-14)
 *
 * - CartIcon       → /cart       (count: useCart items)
 * - FavoritesIcon  → /favorites  (count: useFavorites totals)
 * - MessagesIcon   → /messages   (count: useThreads unread sum)
 * - OrdersIcon     → /orders     (count: useOpenOrdersCount)
 *
 * Alle abonnieren die existierenden TanStack-Query-Hooks — keine neuen
 * Backend-Endpoints. Polling-Intervalle wie in den Hooks definiert.
 */
import { useCart } from '@/lib/cart';
import { useFavorites } from '@/lib/favorites';
import { useThreads } from '@/lib/messages';
import { useOpenOrdersCount } from '@/lib/orders';
import { HeaderIcon } from './HeaderIcon';

export function CartIcon() {
  const { data } = useCart();
  return (
    <HeaderIcon
      to="/cart"
      icon={<span className="material-symbols-outlined">shopping_cart</span>}
      count={data?.items.length ?? 0}
      label="Warenkorb"
      testId="header-cart"
    />
  );
}

export function FavoritesIcon() {
  const { data } = useFavorites();
  const total = (data?.totalGroups ?? 0) + (data?.totalProducts ?? 0);
  return (
    <HeaderIcon
      to="/favorites"
      icon={<span className="material-symbols-outlined">favorite</span>}
      count={total}
      label="Favoriten"
      testId="header-favorites"
    />
  );
}

export function MessagesIcon() {
  const { data } = useThreads();
  const unread = (data?.threads ?? []).reduce((sum, t) => sum + (t.unreadCount ?? 0), 0);
  return (
    <HeaderIcon
      to="/messages"
      icon={<span className="material-symbols-outlined">mail</span>}
      count={unread}
      label="Nachrichten"
      testId="header-messages"
    />
  );
}

export function OrdersIcon() {
  const count = useOpenOrdersCount();
  return (
    <HeaderIcon
      to="/orders"
      icon={<span className="material-symbols-outlined">receipt_long</span>}
      count={count}
      label="Meine Bestellungen"
      testId="header-orders"
    />
  );
}
