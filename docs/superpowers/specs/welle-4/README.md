# Welle 4 Spec: Webapp-Shell

> **Status:** Draft
> **Dauer:** 1 Woche
> **Ziel:** Webapp-Shell steht: Routing, Auth-Flow, PWA, Design-Tokens, Rollen-Guards. Pages kommen in Welle 5.

## Voraussetzungen

- Welle 1 (Server) komplett
- Welle 2 (Auth + Service-Layer) komplett
- Welle 3 (Realtime) komplett

## Scope

| # | Komponente | Plan | Aufwand |
|---|---|---|---|
| 1 | Vite + React 19 + TypeScript + PWA-Setup | `welle-4-01-vite-pwa.md` | 1 Tag |
| 2 | TanStack-Query + api()-Wrapper + Auth-Context | `welle-4-02-tanstack-auth.md` | 1.5 Tage |
| 3 | Routing + Role-Guards + Layouts | `welle-4-03-routing-guards.md` | 1 Tag |
| 4 | shadcn-UI + Design-Tokens + i18n | `welle-4-04-ui-i18n.md` | 1.5 Tage |

**Total: 5 Tage**

## Architektur

```
wirtschaft-webapp/
├── public/
│   ├── manifest.json
│   ├── icons/ (PWA-Icons)
│   └── offline.html
├── src/
│   ├── main.tsx
│   ├── App.tsx                    # Route-Tree + Provider-Stack
│   ├── lib/
│   │   ├── api.ts                 # HTTP-Wrapper (Bearer + 401-Refresh)
│   │   ├── socket.ts              # Socket.io-Client
│   │   ├── auth.tsx               # AuthContext (Token, User, login/logout/refresh)
│   │   ├── i18n.ts                # i18next-Setup
│   │   ├── react-query.ts         # QueryClient-Setup
│   │   └── queries/               # TanStack-Hooks pro Domain
│   ├── components/
│   │   ├── ui/                    # shadcn-Primitives
│   │   ├── auth/                  # RequireAuth, RoleGuard
│   │   ├── layout/                # AppLayout, RoleLayouts
│   │   ├── nav/                   # BottomNav, Sidebar
│   │   └── pwa/                   # InstallPrompt, OfflineIndicator
│   ├── pages/                     # Feature-basiert (kommt in Welle 5)
│   │   ├── auth/                  # signin, signup
│   │   ├── onboarding/            # wizard
│   │   └── (mehr in Welle 5)
│   ├── stores/                    # Zustand (cart, checkout)
│   ├── styles/
│   │   ├── tokens-light.json      # M3-Tokens
│   │   ├── tokens-dark.json
│   │   └── globals.css            # Tailwind-Imports
│   └── i18n/
│       ├── de.json                # Deutsche Übersetzungen
│       └── en.json
└── tests/                         # vitest + @testing-library
```

## Tech Stack

| Tool | Version | Zweck |
|---|---|---|
| vite | ^5 | Build |
| @vitejs/plugin-react | ^4 | React-Plugin |
| vite-plugin-pwa | ^0.20 | PWA-Setup |
| react | 19 | UI |
| react-dom | 19 | |
| react-router-dom | ^6 | Routing (in Welle 4 Plan 03) |
| @tanstack/react-query | ^5 | Server-State |
| @tanstack/react-router | (optional, später) |  |
| react-hook-form | ^7 | Forms |
| zod | ^3.25 | Validation |
| i18next + react-i18next | ^23 | i18n |
| shadcn/ui | latest | Component-Primitives |
| tailwindcss | ^3.4 | Styling |
| @radix-ui/react-* | latest | Headless-Primitives |
| lucide-react | latest | Icons |
| zustand | ^5 | Cart/Checkout-State |
| socket.io-client | ^4 | Realtime |
| @testing-library/react | ^16 | Component-Tests |
| vitest | ^2 | Test-Runner |

## Definition of Done

- [ ] Vite-Build erfolgreich (`npm run build`)
- [ ] Dev-Server läuft (`npm run dev`)
- [ ] PWA-Install-Prompt funktioniert
- [ ] Service-Worker registriert in Production-Build
- [ ] TanStack-Query-Devtools in Dev sichtbar
- [ ] Auth-Context: Login → Token in localStorage + User im Context
- [ ] API-Wrapper: 401 triggert automatischen Refresh
- [ ] Role-Guards: `RequireAuth` + `RoleGuard` blocken Zugriff
- [ ] Layouts: ConsumerShell, ProducerShell, AdminShell
- [ ] i18n: Deutsche + Englische Übersetzungen
- [ ] Design-Tokens (M3): light + dark theme
- [ ] Coverage ≥ 70% global
- [ ] All Quality-Gates PASSED
