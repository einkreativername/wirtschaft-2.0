# Welle 0 Plan 01: Repo-Layout (Skeleton pro Repo)

> **Status:** Draft
> **Repo:** wirtschaft-server, wirtschaft-webapp, wirtschaft-shared
> **Geschätzter Aufwand:** 2 Stunden

## Goal

Jedes der 3 Repos hat ein minimales Skeleton (package.json, tsconfig.json, .eslintrc.json, .gitignore, README.md, src/index.ts als Smoke-Test), sodass `npm install && npm run lint && npm run typecheck && npm test` ohne Fehler durchläuft.

## Architecture

3 Repos, jedes eigenständig, aber konsistente Toolchain:
- TypeScript 5+ strict
- ESM (ES Modules, `"type": "module"` in package.json)
- ESLint 8+ mit TypeScript-Plugin
- Prettier 3+
- Vitest 2+ für Unit-Tests
- Engines: Node >= 22

## Tech Stack

| Tool | Version | Zweck |
|---|---|---|
| Node | 22+ | Runtime |
| TypeScript | 5+ | Type-Safety |
| ESM | native | Module-System |
| ESLint | 8+ | Linting |
| Prettier | 3+ | Formatting |
| Vitest | 2+ | Testing |

## Task 1: wirtschaft-shared (einfachstes Repo)

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.eslintrc.json`
- Create: `.gitignore`
- Create: `README.md`
- Create: `src/index.ts` (Smoke-Test)
- Create: `src/__tests__/index.test.ts`

### Step 1: RED — Test schreiben

**File:** `src/__tests__/index.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import { APP_NAME, APP_VERSION } from '../index';

describe('wirtschaft-shared smoke-test', () => {
  it('exports APP_NAME', () => {
    expect(APP_NAME).toBe('wirtschaft-shared');
  });

  it('exports APP_VERSION', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
```

### Step 2: RED — Test laufen lassen

```bash
cd /Users/sk/Projects/wirtschaft-shared
npm install
npm test
# Expected: FAIL (src/index.ts existiert nicht)
```

### Step 3: GREEN — Implementation schreiben

**File:** `src/index.ts`

```typescript
export const APP_NAME = 'wirtschaft-shared';
export const APP_VERSION = '0.1.0';

export const USER_ROLES = ['CONSUMER', 'PRODUCER', 'MUNICIPAL', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUS = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELED', 'EXPIRED'] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const PAYMENT_STATUS = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];
```

**File:** `package.json`

```json
{
  "name": "@wirtschaft/shared",
  "version": "0.1.0",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch",
    "lint": "eslint . --max-warnings=0",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "engines": {
    "node": ">=22"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@typescript-eslint/eslint-plugin": "^7",
    "@typescript-eslint/parser": "^7",
    "eslint": "^8",
    "typescript": "^5",
    "vitest": "^2"
  }
}
```

**File:** `tsconfig.json`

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
    "outDir": "./dist",
    "rootDir": "./src",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**File:** `.eslintrc.json`

```json
{
  "parser": "@typescript-eslint/parser",
  "plugins": ["@typescript-eslint"],
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended"
  ],
  "parserOptions": {
    "ecmaVersion": 2022,
    "sourceType": "module"
  },
  "env": {
    "node": true,
    "es2022": true
  },
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn"
  }
}
```

**File:** `.gitignore`

```
node_modules/
dist/
*.log
.env
.env.local
.env.production
.DS_Store
coverage/
.vitest-cache/
```

**File:** `README.md`

```markdown
# @wirtschaft/shared

Geteilte TypeScript-Typen, Zod-Contracts und Constants für wirtschaft-server + wirtschaft-webapp.

## Usage

\`\`\`bash
npm install @wirtschaft/shared
\`\`\`

\`\`\`typescript
import { USER_ROLES, type UserRole } from '@wirtschaft/shared';
\`\`\`
```

### Step 4: GREEN — Test grün

```bash
npm test
# Expected: PASS
```

### Step 5: Quality-Gates

```bash
npm run lint
npm run typecheck
npm run build
# Expected: all green
```

### Step 6: COMMIT

```bash
git add .
git commit -m "chore(shared): init repo skeleton with smoke test"
```

## Task 2: wirtschaft-server (Express-Skeleton)

**Files:**
- Create: `package.json` (mit express, drizzle, bullmq, etc.)
- Create: `tsconfig.json`
- Create: `.eslintrc.json`
- Create: `.gitignore`
- Create: `Dockerfile`
- Create: `railway.json`
- Create: `start.sh`
- Create: `drizzle.config.ts`
- Create: `src/index.ts` (Smoke-Test mit Express)
- Create: `src/__tests__/index.test.ts`

**Hinweis:** Implementierung analog zu Task 1, aber mit Express + Vitest+Supertest.

**File:** `src/index.ts` (Smoke-Test)

```typescript
import express, { type Express, type Request, type Response } from 'express';

export function createApp(): Express {
  const app = express();
  app.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'wirtschaft-server' });
  });
  return app;
}

// Start-Server (nur wenn direkt aufgerufen, nicht im Test)
if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT ?? 3001);
  createApp().listen(port, () => {
    console.log(`wirtschaft-server listening on :${port}`);
  });
}
```

**File:** `src/__tests__/index.test.ts`

```typescript
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../index';

describe('wirtschaft-server smoke-test', () => {
  it('GET /health returns ok', async () => {
    const app = createApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'wirtschaft-server' });
  });
});
```

**Commit:** `chore(server): init repo skeleton with express + health endpoint`

## Task 3: wirtschaft-webapp (Vite-React-Skeleton)

**Files:**
- Create: `package.json` (mit vite, react, tanstack-query, etc.)
- Create: `tsconfig.json`, `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `tailwind.config.js`
- Create: `postcss.config.js`
- Create: `index.html`
- Create: `.eslintrc.json`
- Create: `.gitignore`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/__tests__/App.test.tsx`

**File:** `src/App.tsx` (Smoke-Test)

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div data-testid="app-shell">WIRtschaft Webapp — MVP-Init</div>
    </QueryClientProvider>
  );
}
```

**File:** `src/main.tsx`

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('Root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

**File:** `src/__tests__/App.test.tsx`

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../App';

describe('wirtschaft-webapp smoke-test', () => {
  it('renders app shell', () => {
    render(<App />);
    expect(screen.getByTestId('app-shell')).toBeInTheDocument();
  });
});
```

**Commit:** `chore(webapp): init repo skeleton with vite + react + tanstack-query`

## Verification Checklist

- [ ] Alle 3 Repos haben: `package.json`, `tsconfig.json`, `.eslintrc.json`, `.gitignore`, `README.md`, Smoke-Test
- [ ] `npm install` in jedem Repo ohne Fehler
- [ ] `npm run lint` in jedem Repo PASSED
- [ ] `npm run typecheck` in jedem Repo PASSED
- [ ] `npm test` in jedem Repo PASSED (Smoke-Test grün)
- [ ] Conventional-Commits eingehalten
- [ ] Branches `feat/welle-0-01-repo-layout` in jedem Repo erstellt + gepusht

## Rollback

- Falls ein Repo nicht funktioniert: Branch löschen, Re-Setup mit `init-repos.sh` neu starten
- Falls Tooling-Problem: `npm install` clean → Re-Run Tests
