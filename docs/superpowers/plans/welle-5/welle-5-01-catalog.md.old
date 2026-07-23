# Welle 5 Plan 01: Catalog-Pages (Browser, Detail)

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 1.5 Tage
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Consumer kann Produkte durchsuchen (Grid) und Details ansehen.

## Task 1: ProductsBrowser

**Files:**
- Create: `src/pages/consumer/ProductsBrowser.tsx`
- Create: `src/pages/consumer/__tests__/ProductsBrowser.test.tsx`
- Create: `src/components/catalog/ProductCard.tsx`
- Create: `src/components/catalog/CategoryFilter.tsx`
- Create: `src/stores/discovery-store.ts` (Zustand: Such-Query, Filter, Geo)

**ProductsBrowser.tsx (Skizze):**
```tsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProducts } from '@/lib/queries/catalog';
import { useGeo } from '@/hooks/useGeo';
import { ProductCard } from '@/components/catalog/ProductCard';
import { CategoryFilter } from '@/components/catalog/CategoryFilter';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export function ProductsBrowser() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const { userLocation } = useGeo();

  const { data: products, isLoading } = useProducts({
    search,
    category: category ?? undefined,
    lat: userLocation?.latitude,
    lng: userLocation?.longitude,
    radiusKm: 50,
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">{t('consumer.findProducts')}</h1>

      <div className="grid lg:grid-cols-4 gap-6">
        <aside className="lg:col-span-1">
          <Input
            type="search"
            placeholder={t('consumer.searchPlaceholder')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-4"
          />
          <CategoryFilter value={category} onChange={setCategory} />
        </aside>

        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
            </div>
          ) : products?.length === 0 ? (
            <p className="text-center text-gray-500 py-12">{t('consumer.noProducts')}</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products?.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

**ProductCard.tsx (Skizze):**
```tsx
import { Link } from 'react-router-dom';
import type { Product } from '@/lib/queries/catalog';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShoppingCart, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ProductCard({ product }: { product: Product }) {
  const { t } = useTranslation();
  return (
    <Card className="overflow-hidden">
      <Link to={`/consumer/products/${product.id}`}>
        <img src={product.imageUrl} alt={product.name} className="w-full h-48 object-cover" />
      </Link>
      <CardContent className="p-4">
        <h3 className="font-semibold text-lg">{product.name}</h3>
        {product.producer && (
          <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
            <MapPin className="h-3 w-3" />
            {product.producer.businessName}
            {product.distance !== undefined && ` • ${product.distance.toFixed(1)} km`}
          </p>
        )}
        <p className="text-primary font-bold text-xl mt-2">
          {product.price.toFixed(2)} € / {product.unit}
        </p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button className="w-full" size="sm">
          <ShoppingCart className="h-4 w-4 mr-2" />
          {t('consumer.addToCart')}
        </Button>
      </CardFooter>
    </Card>
  );
}
```

**CategoryFilter.tsx (Skizze):**
```tsx
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

const CATEGORIES = ['Obst', 'Gemüse', 'Milchprodukte', 'Fleisch', 'Backwaren', 'Eier', 'Honig', 'Sonstiges'];

export function CategoryFilter({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  return (
    <RadioGroup value={value ?? ''} onValueChange={(v) => onChange(v || null)}>
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="" id="all" />
          <Label htmlFor="all">Alle</Label>
        </div>
        {CATEGORIES.map((cat) => (
          <div key={cat} className="flex items-center space-x-2">
            <RadioGroupItem value={cat} id={cat} />
            <Label htmlFor={cat}>{cat}</Label>
          </div>
        ))}
      </div>
    </RadioGroup>
  );
}
```

**Tests:**
- ProductsBrowser: renders loading skeleton when isLoading=true
- ProductsBrowser: renders products when data loaded
- ProductsBrowser: filters by category
- ProductsBrowser: filters by search query
- ProductsBrowser: empty state when no products
- ProductCard: shows price + producer name
- ProductCard: links to detail page

## Task 2: ProductDetail

**Files:**
- Create: `src/pages/consumer/ProductDetail.tsx`
- Create: `src/pages/consumer/__tests__/ProductDetail.test.tsx`
- Create: `src/components/catalog/AddToCartButton.tsx`
- Create: `src/components/catalog/ProducerInfo.tsx`

**ProductDetail.tsx (Skizze):**
```tsx
import { useParams, Link } from 'react-router-dom';
import { useProduct, useProducer } from '@/lib/queries/catalog';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AddToCartButton } from '@/components/catalog/AddToCartButton';
import { ProducerInfo } from '@/components/catalog/ProducerInfo';
import { useTranslation } from 'react-i18next';
import { ChevronLeft } from 'lucide-react';

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { data: product, isLoading } = useProduct(id!);
  const { data: producer } = useProducer(product?.producerId ?? '');

  if (isLoading) return <Skeleton className="h-screen" />;
  if (!product) return <p>Produkt nicht gefunden</p>;

  return (
    <div className="container mx-auto px-4 py-8">
      <Link to="/consumer/products" className="text-sm text-gray-600 hover:text-primary mb-4 inline-flex items-center">
        <ChevronLeft className="h-4 w-4" /> Zurück
      </Link>

      <div className="grid lg:grid-cols-2 gap-8">
        <div>
          <img src={product.imageUrl} alt={product.name} className="w-full rounded-lg" />
          {product.images && product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-2 mt-2">
              {product.images.slice(1).map((img) => (
                <img key={img.id} src={img.url} alt="" className="rounded" />
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p className="text-3xl text-primary font-bold mt-4">
            {product.price.toFixed(2)} € / {product.unit}
          </p>
          {product.description && (
            <p className="text-gray-700 mt-4">{product.description}</p>
          )}

          <Card className="mt-6">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold">Verfügbar:</span>
                <span>{product.quantity} {product.unit}</span>
              </div>
              {product.organicCert && (
                <Badge variant="secondary" className="mt-2">🌱 Bio</Badge>
              )}
            </CardContent>
          </Card>

          <AddToCartButton product={product} className="mt-6 w-full" size="lg" />

          {producer && <ProducerInfo producer={producer} className="mt-8" />}
        </div>
      </div>
    </div>
  );
}
```

**AddToCartButton.tsx (Skizze):**
```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/stores/cart-store';
import { ShoppingCart, Check } from 'lucide-react';
import type { Product } from '@/lib/queries/catalog';
import { useTranslation } from 'react-i18next';

export function AddToCartButton({ product, ...props }: { product: Product } & React.ComponentProps<typeof Button>) {
  const { t } = useTranslation();
  const { addItem, getItemQuantity } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const inCart = getItemQuantity(product.id);

  const handleAdd = () => {
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      quantity: 1,
      producerId: product.producerId,
      producerName: product.producer?.businessName ?? '',
      maxQuantity: product.quantity,
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2000);
  };

  return (
    <Button onClick={handleAdd} {...props}>
      {justAdded ? (
        <><Check className="h-4 w-4 mr-2" /> {t('consumer.addedToCart')}</>
      ) : (
        <><ShoppingCart className="h-4 w-4 mr-2" /> {t('consumer.addToCart')}{inCart > 0 && ` (${inCart})`}</>
      )}
    </Button>
  );
}
```

**Tests:**
- ProductDetail: shows loading state
- ProductDetail: shows product details
- ProductDetail: shows producer info
- AddToCartButton: adds to cart on click
- AddToCartButton: shows check icon after add
- AddToCartButton: shows current quantity

## Definition of Done

- [ ] ProductsBrowser funktioniert mit Filter + Search
- [ ] ProductDetail zeigt alle relevanten Infos
- [ ] AddToCartButton integriert mit cart-store
- [ ] ProducerInfo zeigt Business-Name + Verifikation
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
