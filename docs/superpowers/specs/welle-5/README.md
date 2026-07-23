# Welle 5 Spec: Consumer/Producer-Pages

> **Status:** Draft
> **Dauer:** 1-2 Wochen
> **Ziel:** Alle Consumer- und Producer-Pages funktionieren, Map + Search + Cart + Checkout + Orders fließen.

## Voraussetzungen

- Welle 1-4 komplett
- Vite-Dev-Server läuft
- Server-API ist erreichbar (http://localhost:3001)

## Scope

| # | Komponente | Plan | Aufwand |
|---|---|---|---|
| 1 | Catalog-Pages (Browser, Detail) | `welle-5-01-catalog.md` | 1.5 Tage |
| 2 | Map-Discovery-Page | `welle-5-02-map.md` | 2 Tage |
| 3 | Search-Page + Filter | `welle-5-03-search.md` | 1 Tag |
| 4 | Cart + Checkout + Stripe | `welle-5-04-cart-checkout.md` | 2 Tage |
| 5 | Consumer Orders + Producer Kanban | `welle-5-05-orders.md` | 2 Tage |
| 6 | Producer Dashboard + Products + Offers + Pickup | `welle-5-06-producer.md` | 3 Tage |

**Total: 11-12 Tage**

## Architektur

```
src/pages/
├── home/
│   └── HomePage.tsx               # Public Landing
├── auth/
│   ├── SignInPage.tsx
│   ├── SignUpPage.tsx
│   ├── VerifyEmailPage.tsx
│   └── OnboardingWizard.tsx
├── consumer/
│   ├── ConsumerHome.tsx           # Dashboard mit Map-Übersicht
│   ├── ProductsBrowser.tsx        # Grid-View + Filter
│   ├── ProductDetail.tsx
│   ├── SearchPage.tsx
│   ├── CartPage.tsx
│   ├── CheckoutPage.tsx
│   ├── OrdersList.tsx
│   └── OrderDetail.tsx
├── producer/
│   ├── ProducerDashboard.tsx
│   ├── ProductsManagement.tsx
│   ├── ProductEdit.tsx
│   ├── OffersManagement.tsx
│   ├── OrdersKanban.tsx
│   ├── PickupLocationsList.tsx
│   ├── PickupLocationDetail.tsx
│   └── NewPickupLocation.tsx
├── admin/                          (kommt in Welle 6)
└── profile/
    └── ProfilePage.tsx
```

## Tech Stack (zusätzlich zu Welle 4)

| Tool | Version | Zweck |
|---|---|---|
| maplibre-gl | ^5 | Map-Component |
| supercluster | ^8 | Pin-Clustering |
| @stripe/react-stripe-js | ^3 | PaymentElement |
| @stripe/stripe-js | ^7 | |
| @hello-pangea/dnd | ^18 | Drag-and-Drop (Kanban) |
| date-fns | ^4 | Datum-Formatierung |

## Definition of Done

- [ ] Alle 12+ Consumer/Producer-Pages implementiert
- [ ] Map zeigt Standorte in 50km-Umkreis
- [ ] Suche + Filter funktioniert
- [ ] Cart (Multi-Producer) + Checkout (Stripe) End-to-End
- [ ] Order-Flow: Consumer bestellt → Producer erhält → Status-Updates
- [ ] Producer-Kanban: Drag-and-Drop Status-Transition
- [ ] E2E-Tests: 1 vollständiger Purchase-Flow, 1 Producer-Order-Management
- [ ] All Quality-Gates PASSED
