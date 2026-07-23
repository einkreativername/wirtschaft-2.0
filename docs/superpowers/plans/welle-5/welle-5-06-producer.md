# Welle 5 Plan 06: Producer-Dashboard + Products + Offers + Pickup

> **Status:** Draft | **Repo:** wirtschaft-webapp | **Aufwand:** 3 Tage
> **Spec:** `docs/superpowers/specs/welle-5/README.md`

## Goal

Producer kann Produkte, Offers, Pickup-Locations und Statistics verwalten.

## Task 1: Producer-Dashboard

**Files:**
- Create: `src/pages/producer/ProducerDashboard.tsx`
- Create: `src/components/producer/DashboardStats.tsx`
- Create: `src/components/producer/RecentOrders.tsx`
- Create: `src/components/producer/StockAlerts.tsx`

**ProducerDashboard.tsx (Skizze):**
```tsx
import { useProducerProfile, useProducerStats } from '@/lib/queries/producer';
import { DashboardStats } from '@/components/producer/DashboardStats';
import { RecentOrders } from '@/components/producer/RecentOrders';
import { StockAlerts } from '@/components/producer/StockAlerts';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Package, ShoppingCart } from 'lucide-react';

export function ProducerDashboard() {
  const { data: profile, isLoading: profileLoading } = useProducerProfile();
  const { data: stats } = useProducerStats();

  if (profileLoading) return <Skeleton className="h-96" />;
  if (!profile) return <p>Produzenten-Profil nicht gefunden</p>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">{profile.businessName}</h1>
        {profile.isVerified ? (
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="h-5 w-5" /> Verifiziert
          </span>
        ) : (
          <span className="flex items-center gap-1 text-yellow-600">
            <AlertCircle className="h-5 w-5" /> Nicht verifiziert
          </span>
        )}
      </div>

      <DashboardStats stats={stats} />

      <div className="grid md:grid-cols-2 gap-6 mt-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" /> Letzte Bestellungen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RecentOrders limit={5} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" /> Niedriger Bestand
            </CardTitle>
          </CardHeader>
          <CardContent>
            <StockAlerts />
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 flex gap-3">
        <Button asChild><Link to="/producer/products/new">Neues Produkt</Link></Button>
        <Button asChild variant="outline"><Link to="/producer/orders">Alle Bestellungen</Link></Button>
      </div>
    </div>
  );
}
```

**DashboardStats.tsx:**
```tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Euro, Package, ShoppingCart, Users } from 'lucide-react';

export function DashboardStats({ stats }: { stats?: { revenue: number; orderCount: number; productCount: number; customerCount: number } }) {
  if (!stats) return null;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Umsatz (30d)" value={`${stats.revenue.toFixed(2)} €`} icon={Euro} />
      <StatCard title="Bestellungen" value={stats.orderCount} icon={ShoppingCart} />
      <StatCard title="Produkte" value={stats.productCount} icon={Package} />
      <StatCard title="Kunden" value={stats.customerCount} icon={Users} />
    </div>
  );
}

function StatCard({ title, value, icon: Icon }: any) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Icon className="h-8 w-8 text-primary" />
          <div>
            <p className="text-sm text-gray-600">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
```

## Task 2: Products-Management

**Files:**
- Create: `src/pages/producer/ProductsManagement.tsx`
- Create: `src/pages/producer/ProductEdit.tsx`
- Create: `src/components/producer/ProductForm.tsx`
- Create: `src/components/producer/ProductRow.tsx`

**ProductsManagement.tsx (Skizze):**
```tsx
import { Link } from 'react-router-dom';
import { useProducerProducts, useDeleteProduct } from '@/lib/queries/catalog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export function ProductsManagement() {
  const { data: products, isLoading } = useProducerProducts();
  const { mutate: deleteProduct } = useDeleteProduct();

  if (isLoading) return <Skeleton className="h-96" />;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Meine Produkte</h1>
        <Button asChild><Link to="/producer/products/new"><Plus className="h-4 w-4 mr-2" /> Neues Produkt</Link></Button>
      </div>

      <div className="space-y-3">
        {products?.map((p) => (
          <Card key={p.id}>
            <CardContent className="p-4 flex items-center gap-4">
              <img src={p.imageUrl} alt={p.name} className="w-16 h-16 rounded object-cover" />
              <div className="flex-1">
                <h3 className="font-semibold">{p.name}</h3>
                <p className="text-sm text-gray-600">{p.price.toFixed(2)} € / {p.unit}</p>
                <p className="text-sm text-gray-500">{p.quantity} {p.unit} verfügbar</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${p.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>
                {p.isAvailable ? 'Verfügbar' : 'Vergriffen'}
              </span>
              <Button asChild variant="ghost" size="icon"><Link to={`/producer/products/${p.id}`}><Edit className="h-4 w-4" /></Link></Button>
              <Button variant="ghost" size="icon" onClick={() => confirm('Löschen?') && deleteProduct(p.id)}>
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

**ProductForm.tsx (Skizze — react-hook-form + Zod):**
```tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const ProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  price: z.number().positive(),
  unit: z.string().min(1).max(32),
  quantity: z.number().int().min(0),
  category: z.string().min(1).max(64),
  isAvailable: z.boolean().default(true),
});

export function ProductForm({ initial, onSubmit, isLoading }: { initial?: any; onSubmit: (data: any) => void; isLoading: boolean }) {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(ProductSchema),
    defaultValues: initial ?? { price: 0, quantity: 0, isAvailable: true },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" {...register('name')} />
        {errors.name && <p className="text-red-500 text-sm">{errors.name.message as string}</p>}
      </div>
      <div>
        <Label htmlFor="description">Beschreibung</Label>
        <Input id="description" {...register('description')} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="price">Preis (€)</Label>
          <Input id="price" type="number" step="0.01" {...register('price', { valueAsNumber: true })} />
        </div>
        <div>
          <Label htmlFor="unit">Einheit</Label>
          <Input id="unit" {...register('unit')} placeholder="kg, Stück, Liter" />
        </div>
      </div>
      {/* ... */}
      <Button type="submit" disabled={isLoading}>Speichern</Button>
    </form>
  );
}
```

**ProductEdit.tsx (Skizze):**
```tsx
import { useParams, useNavigate } from 'react-router-dom';
import { useProduct, useUpdateProduct, useCreateProduct } from '@/lib/queries/catalog';
import { ProductForm } from '@/components/producer/ProductForm';

export function ProductEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const { data: product } = useProduct(id!);
  const { mutate: create } = useCreateProduct();
  const { mutate: update } = useUpdateProduct(id!);

  if (!isNew && !product) return <p>Lädt...</p>;

  const onSubmit = (data: any) => {
    if (isNew) {
      create(data, { onSuccess: () => navigate('/producer/products') });
    } else {
      update(data, { onSuccess: () => navigate('/producer/products') });
    }
  };

  return <ProductForm initial={product} onSubmit={onSubmit} isLoading={false} />;
}
```

## Task 3: Offers + Pickup-Locations

**Files:**
- Create: `src/pages/producer/OffersManagement.tsx`
- Create: `src/components/producer/OfferRow.tsx`
- Create: `src/pages/producer/PickupLocationsList.tsx`
- Create: `src/pages/producer/PickupLocationDetail.tsx`
- Create: `src/pages/producer/NewPickupLocation.tsx`

**OffersManagement.tsx (Skizze):**
```tsx
import { useProducerOffers } from '@/lib/queries/catalog';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function OffersManagement() {
  const { data: offers, isLoading } = useProducerOffers();
  if (isLoading) return <Skeleton className="h-96" />;
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Meine Angebote</h1>
      <div className="space-y-3">
        {offers?.map((o) => (
          <Card key={o.id}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex-1">
                <p className="font-medium">{o.productName} @ {o.locationName}</p>
                <p className="text-sm text-gray-600">{o.price.toFixed(2)} € • {o.stock} auf Lager</p>
              </div>
              <span className={`text-sm ${o.stock > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {o.stock > 0 ? 'Verfügbar' : 'Ausverkauft'}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

**PickupLocationsList.tsx (Skizze):**
```tsx
import { Link } from 'react-router-dom';
import { useProducerLocations } from '@/lib/queries/pickup';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Plus, Edit } from 'lucide-react';

export function PickupLocationsList() {
  const { data: locations } = useProducerLocations();
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between mb-6">
        <h1 className="text-3xl font-bold">Abholstandorte</h1>
        <Button asChild><Link to="/producer/pickup-locations/new"><Plus className="h-4 w-4 mr-2" /> Neu</Link></Button>
      </div>
      <div className="space-y-3">
        {locations?.map((loc) => (
          <Card key={loc.id}>
            <CardContent className="p-4 flex items-center gap-4">
              <MapPin className="h-5 w-5 text-primary" />
              <div className="flex-1">
                <p className="font-semibold">{loc.name}</p>
                <p className="text-sm text-gray-600">{loc.address}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${loc.isActive ? 'bg-green-100' : 'bg-gray-100'}`}>
                {loc.isActive ? 'Aktiv' : 'Inaktiv'}
              </span>
              <Button asChild variant="ghost" size="icon"><Link to={`/producer/pickup-locations/${loc.id}`}><Edit className="h-4 w-4" /></Link></Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

## Task 4: Statistics

**Files:**
- Create: `src/pages/producer/Statistics.tsx`
- Create: `src/components/producer/RevenueChart.tsx`
- Create: `src/components/producer/TopProductsChart.tsx`

**Statistics.tsx (Skizze):**
```tsx
import { useProducerStats } from '@/lib/queries/producer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RevenueChart } from '@/components/producer/RevenueChart';
import { TopProductsChart } from '@/components/producer/TopProductsChart';

export function Statistics() {
  const { data: stats } = useProducerStats();
  if (!stats) return <p>Lädt...</p>;
  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Statistiken</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Umsatz (30 Tage)</CardTitle></CardHeader>
          <CardContent><RevenueChart data={stats.revenueByDay} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Top-Produkte</CardTitle></CardHeader>
          <CardContent><TopProductsChart data={stats.topProducts} /></CardContent>
        </Card>
      </div>
    </div>
  );
}
```

**Hinweis:** RevenueChart nutzt Recharts (in package.json als dependency).

## Definition of Done

- [ ] Producer-Dashboard mit Stats + Recent-Orders + Stock-Alerts
- [ ] Products-Management mit Form + Validation
- [ ] Offers-Management (Liste)
- [ ] Pickup-Locations-Management (Liste + Detail + Create)
- [ ] Statistics-Page mit Recharts
- [ ] Tests: ≥ 75% Coverage
- [ ] All Quality-Gates PASSED
