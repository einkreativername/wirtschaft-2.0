# Welle 0 Plan 01: Monorepo-Layout (Skeleton)

> **Status:** Rev1 (2026-07-23) — **Monorepo** statt Multi-Repo (siehe ADR-0002-Rev1)
> **Repo:** wirtschaft-2.0 (1 Repo, pnpm-Workspaces)
> **Aufwand:** 2 Stunden (initial 2h, geprüft mit TDD-Durchlauf)

## Goal

Ein Monorepo (`wirtschaft-2.0/`) mit 3 Packages (apps/server, apps/webapp, packages/shared), das `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` ohne Fehler durchläuft.

## Architecture

```
wirtschaft-2.0/
├── package.json                # pnpm-workspace-root
├── pnpm-workspace.yaml         # packages: apps/*, packages/*
├── tsconfig.base.json          # Geteilte TS-Compiler-Options + Path-Aliase
├── .npmrc                      # pnpm-Config
├── .gitignore                  # Root-Level
├── README.md                   # Repo-Overview
├── .github/workflows/ci.yml    # 1× CI
│
├── apps/
│   ├── server/                 # Express + Helmet + CORS + Vitest
│   │   ├── package.json        # @wirtschaft/server, workspace:@wirtschaft/shared
│   │   ├── tsconfig.json       # extends: ../../tsconfig.base.json
│   │   ├── .eslintrc.json
│   │   └── src/
│   │       ├── index.ts        # Express-App + /health
│   │       └── __tests__/index.test.ts
│   │
│   └── webapp/                 # Vite + React 19 + TanStack Query
│       ├── package.json        # @wirtschaft/webapp, workspace:@wirtschaft/shared
│       ├── tsconfig.json
│       ├── vite.config.ts      # Vite + Path-Aliase
│       ├── vitest.config.ts    # Vitest + jsdom
│       ├── index.html
│       ├── .eslintrc.json      # ESLint + React-Plugin
│       └── src/
│           ├── main.tsx
│           ├── App.tsx
│           ├── test-setup.ts   # jest-dom
│           └── __tests__/App.test.tsx
│
├── packages/
│   └── shared/                 # Domain-Enums, später Zod-Contracts
│       ├── package.json        # @wirtschaft/shared
│       ├── tsconfig.json
│       ├── .eslintrc.json
│       └── src/
│           ├── index.ts        # USER_ROLES, ORDER_STATUS, PAYMENT_STATUS
│           └── __tests__/index.test.ts
│
├── docs/                       # Spec-Pack (siehe docs/README.md)
│   ├── superpowers/            # 76 Markdown-Files
│   ├── analysis/               # 1.0-Analyse
│   ├── design/                 # 4 Design-Files (.dc.html)
│   └── WIRTSCHAFT-2.0-NEUENTWICKLUNGSKONZEPT.md
│
└── scripts/                    # 5 Setup + 4 Quality
    ├── setup/
    └── quality/
```

## Tech Stack

| Tool | Version | Zweck |
|------|---------|-------|
| Node | 22+ | Runtime |
| pnpm | 10+ | Package-Manager + Workspaces |
| TypeScript | 5+ | Type-Safety |
| ESM | native | Module-System |
| ESLint | 8+ | Linting |
| Vitest | 2+ | Testing |
| Express | 4+ | Server (apps/server) |
| Vite | 5+ | Build-Tool (apps/webapp) |
| React | 19 | UI-Framework (apps/webapp) |
| TanStack Query | 5+ | Server-State (apps/webapp) |

## Task 1: Root-Setup

**Files:**
- Create: `package.json` (workspace-root)
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.npmrc`
- Create: `README.md`
- Create: `.github/workflows/ci.yml`

### Root `package.json`

```json
{
  "name": "wirtschaft-2.0",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.30.0",
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm -r --parallel dev",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck",
    "test": "pnpm -r test",
    "test:coverage": "pnpm -r test:coverage"
  },
  "engines": {
    "node": ">=22",
    "pnpm": ">=10"
  }
}
```

### `pnpm-workspace.yaml`

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

### `tsconfig.base.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "esModuleInterop": true,
    "forceConsistentCasingInFileNames": true,
    "strict": true,
    "noImplicitAny": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true,
    "baseUrl": ".",
    "paths": {
      "@wirtschaft/shared": ["./packages/shared/src/index.ts"],
      "@wirtschaft/shared/*": ["./packages/shared/src/*"]
    }
  },
  "exclude": ["node_modules", "dist", "**/dist", "coverage", "**/coverage"]
}
```

## Task 2: `packages/shared` (Domain-Enums)

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/.eslintrc.json`
- Create: `packages/shared/src/index.ts`
- Create: `packages/shared/src/__tests__/index.test.ts`

### TDD: RED → GREEN

**Test (RED):**
```typescript
// packages/shared/src/__tests__/index.test.ts
import { describe, it, expect } from 'vitest';
import { APP_NAME, APP_VERSION, USER_ROLES, ORDER_STATUS, PAYMENT_STATUS, type UserRole, type OrderStatus, type PaymentStatus } from '../index.js';

describe('wirtschaft-shared smoke-test', () => {
  it('exports APP_NAME', () => { expect(APP_NAME).toBe('wirtschaft-shared'); });
  it('exports APP_VERSION', () => { expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/); });
  it('exports USER_ROLES enum', () => { expect(USER_ROLES).toEqual(['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN']); });
  it('exports ORDER_STATUS enum', () => { expect(ORDER_STATUS).toEqual(['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'EXPIRED']); });
  it('exports PAYMENT_STATUS enum', () => { expect(PAYMENT_STATUS).toEqual(['PENDING', 'PAID', 'FAILED', 'REFUNDED']); });
  it('UserRole type works', () => { const r: UserRole = 'CONSUMER'; expect(USER_ROLES).toContain(r); });
  it('OrderStatus type works', () => { const s: OrderStatus = 'PENDING'; expect(ORDER_STATUS).toContain(s); });
  it('PaymentStatus type works', () => { const s: PaymentStatus = 'PAID'; expect(PAYMENT_STATUS).toContain(s); });
});
```

**Implementation (GREEN):**
```typescript
// packages/shared/src/index.ts
export const APP_NAME = 'wirtschaft-shared';
export const APP_VERSION = '0.1.0';

export const USER_ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUS = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'EXPIRED'] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const PAYMENT_STATUS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];
```

**Tests:** 8/8 passed

## Task 3: `apps/server` (Express + Health-Endpoint)

**Files:**
- Create: `apps/server/package.json`
- Create: `apps/server/tsconfig.json`
- Create: `apps/server/.eslintrc.json`
- Create: `apps/server/src/index.ts`
- Create: `apps/server/src/__tests__/index.test.ts`

**Dependencies:**
- `express`, `cors`, `helmet`
- `pino`, `pino-http` (kommt in Welle 1)
- `supertest`, `vitest` (dev)
- `@wirtschaft/shared` (workspace)

**Test (RED):**
```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../index.js';

describe('wirtschaft-server smoke-test', () => {
  it('GET /health returns ok', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'wirtschaft-server' });
  });
});
```

**Implementation (GREEN):**
```typescript
import express, { type Express, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';

export const APP_NAME = 'wirtschaft-server';
export const APP_VERSION = '0.1.0';

export function createApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: APP_NAME });
  });
  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 3001);
  createApp().listen(port, () => {
    console.log(`${APP_NAME} v${APP_VERSION} listening on :${port}`);
  });
}
```

**Tests:** 1/1 passed

## Task 4: `apps/webapp` (Vite + React 19 + TanStack)

**Files:**
- Create: `apps/webapp/package.json`
- Create: `apps/webapp/tsconfig.json`
- Create: `apps/webapp/vite.config.ts`
- Create: `apps/webapp/vitest.config.ts`
- Create: `apps/webapp/index.html`
- Create: `apps/webapp/.eslintrc.json`
- Create: `apps/webapp/src/main.tsx`
- Create: `apps/webapp/src/App.tsx`
- Create: `apps/webapp/src/test-setup.ts`
- Create: `apps/webapp/src/__tests__/App.test.tsx`

**Test (RED):**
```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App';

describe('wirtschaft-webapp smoke-test', () => {
  it('renders app shell with QueryClientProvider', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });
  it('displays MVP-Init message', () => {
    render(<App />);
    expect(screen.getByText(/WIRtschaft Webapp/)).toBeInTheDocument();
  });
});
```

**Implementation (GREEN):**
```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { APP_NAME, APP_VERSION } from '@wirtschaft/shared';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60, retry: 1 } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div data-testid="app-shell" className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <h1 className="text-4xl font-bold text-primary">WIRtschaft Webapp</h1>
          <p className="mt-2 text-on-surface/70">{APP_NAME} v{APP_VERSION} — MVP-Init</p>
        </div>
      </div>
    </QueryClientProvider>
  );
}
```

**Tests:** 2/2 passed

## Task 5: CI-Workflow (1× Pipeline)

**File:** `.github/workflows/ci.yml`

```yaml
name: CI
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
env: { NODE_VERSION: '22' }
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with: { version: 10 }
      - uses: actions/setup-node@v4
        with: { node-version: ${{ env.NODE_VERSION }}, cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: coverage-${{ github.sha }}
          path: |
            apps/*/coverage
            packages/*/coverage
          if-no-files-found: ignore
          retention-days: 7
```

## Verification Checklist

- [x] Root `package.json` mit pnpm-packageManager
- [x] `pnpm-workspace.yaml` mit apps/* + packages/*
- [x] `tsconfig.base.json` mit Path-Aliase `@wirtschaft/shared`
- [x] 3 Packages: shared, server, webapp
- [x] `pnpm install` ohne Fehler
- [x] `pnpm test`: 11/11 passed (8 shared + 1 server + 2 webapp)
- [x] `pnpm lint`: clean (alle 3 Pakete)
- [x] `pnpm typecheck`: clean (alle 3 Pakete)
- [x] `pnpm build`: dist/ generiert (alle 3 Pakete)
- [x] CI-Workflow in `.github/workflows/ci.yml`
- [x] Conventional-Commits eingehalten
- [x] ADR-0002-Rev1: Monorepo (statt Multi-Repo)

## Notes

- pnpm-Workspace-Aliase (`workspace:*`) statt npm-publish für interne Packages
- TS-Path-Aliase in `tsconfig.base.json` ermöglicht direkten Import ohne Build-Step
- pnpm --filter für selektive Operations: `pnpm --filter @wirtschaft/webapp dev`
- CI läuft 1× Pipeline (pnpm -r führt parallel pro Package aus)
- Vite 5.x statt 6.x wegen vitest-2-Kompatibilität
- Root-Lockfile (pnpm-lock.yaml) trackt alle 3 Pakete
