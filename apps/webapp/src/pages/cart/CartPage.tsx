import { useNavigate } from 'react-router-dom';
import { useCart, useUpdateCartItem, useRemoveCartItem, useClearCart, type CartItem } from '@/lib/cart';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { motion, AnimatePresence } from 'motion/react';

const PLATFORM_FEE_PERCENT = 5;

export function CartPage() {
  const navigate = useNavigate();
  const { data, isLoading } = useCart();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    );
  }

  const items = data?.items ?? [];
  const subtotalCents = data?.totalCents ?? 0;
  const platformFeeCents = Math.round(subtotalCents * (PLATFORM_FEE_PERCENT / 100));
  const totalCents = subtotalCents + platformFeeCents;

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <span className="material-symbols-outlined text-6xl mb-4 text-muted-foreground block">shopping_cart</span>
        <h1 className="text-2xl font-bold mb-2">Dein Warenkorb ist leer</h1>
        <p className="text-muted-foreground mb-6">
          Entdecke regionale Produkte in deiner Nähe.
        </p>
        <Button onClick={() => navigate('/discover')}>Jetzt entdecken</Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Warenkorb</h1>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <AnimatePresence>
            {items.map((item: CartItem) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -10 }}
                layout
              >
                <Card data-testid={`cart-item-${item.id}`}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{item.productName}</h3>
                      <p className="text-sm text-muted-foreground">
                        {(item.unitPriceCents / 100).toFixed(2)} € / Einheit
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => updateItem.mutate({ itemId: item.id, quantity: Math.max(0, item.quantity - 1) })}
                        aria-label="Anzahl verringern"
                      >
                        <span className="material-symbols-outlined text-base">remove</span>
                      </Button>
                      <span className="w-10 text-center font-medium" data-testid={`cart-item-qty-${item.id}`}>
                        {item.quantity}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => updateItem.mutate({ itemId: item.id, quantity: item.quantity + 1 })}
                        aria-label="Anzahl erhöhen"
                      >
                        <span className="material-symbols-outlined text-base">add</span>
                      </Button>
                    </div>
                    <p className="font-semibold w-20 text-right">
                      {((item.unitPriceCents * item.quantity) / 100).toFixed(2)} €
                    </p>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => removeItem.mutate(item.id)}
                      aria-label="Entfernen"
                    >
                      <span className="material-symbols-outlined text-lg text-destructive">delete</span>
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <aside>
          <Card data-testid="cart-summary">
            <CardContent className="p-4 space-y-2">
              <h2 className="font-semibold text-lg mb-3">Zusammenfassung</h2>
              <div className="flex justify-between text-sm">
                <span>Zwischensumme</span>
                <span>{(subtotalCents / 100).toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Plattform-Gebühr ({PLATFORM_FEE_PERCENT}%)</span>
                <span>{(platformFeeCents / 100).toFixed(2)} €</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-lg">
                <span>Gesamt</span>
                <span data-testid="cart-total">{(totalCents / 100).toFixed(2)} €</span>
              </div>
              <Button
                className="w-full mt-4"
                size="lg"
                onClick={() => navigate('/checkout')}
                data-testid="checkout-button"
              >
                Zur Kasse
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => {
                  if (confirm('Warenkorb wirklich leeren?')) clearCart.mutate();
                }}
              >
                Warenkorb leeren
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
