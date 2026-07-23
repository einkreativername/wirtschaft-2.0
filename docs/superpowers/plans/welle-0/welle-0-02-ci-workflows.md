# Welle 0 Plan 02: CI-Workflows (GitHub Actions)

> **Status:** Draft
> **Repo:** wirtschaft-server, wirtschaft-webapp, wirtschaft-shared
> **Geschätzter Aufwand:** 2 Stunden

## Goal

Jedes Repo hat GitHub-Actions-Workflows für: Lint, Typecheck, Test, Build. Bei Push auf `main` oder PR gegen `main` müssen alle Workflows PASSED sein (Branch-Protection erzwingt das).

## Architecture

Pro Repo 3 Workflows in `.github/workflows/`:
1. `lint.yml` — ESLint-Check
2. `typecheck.yml` — TypeScript-Compile-Check
3. `test.yml` — Vitest-Tests + Coverage
4. `build.yml` — Production-Build (nur server + webapp, nicht shared)

## Tech Stack

| Tool | Zweck |
|---|---|
| GitHub Actions | CI-Runner |
| Node 22 | Runtime |
| npm | Package-Manager |
| vitest | Test-Runner |

## Task 1: wirtschaft-shared Workflows

**Files:**
- Create: `.github/workflows/lint.yml`
- Create: `.github/workflows/typecheck.yml`
- Create: `.github/workflows/test.yml`

**File:** `.github/workflows/lint.yml`

```yaml
name: Lint

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
```

**File:** `.github/workflows/typecheck.yml`

```yaml
name: Typecheck

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run typecheck
```

**File:** `.github/workflows/test.yml`

```yaml
name: Test

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm test
```

**Commit:** `chore(ci): add lint + typecheck + test workflows`

## Task 2: wirtschaft-server Workflows (zusätzlich: Build + Docker)

**Files:**
- Create: `.github/workflows/lint.yml` (wie shared)
- Create: `.github/workflows/typecheck.yml` (wie shared)
- Create: `.github/workflows/test.yml` (wie shared, mit PostgreSQL + Redis Service)
- Create: `.github/workflows/build.yml` (Docker-Build)

**File:** `.github/workflows/test.yml` (mit Services)

```yaml
name: Test

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: wirtschaft
          POSTGRES_PASSWORD: wirtschaft
          POSTGRES_DB: wirtschaft_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U wirtschaft"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7
        ports:
          - 6379:6379
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    env:
      DATABASE_URL: postgres://wirtschaft:wirtschaft@localhost:5432/wirtschaft_test?schema=public
      REDIS_URL: redis://localhost:6379
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run db:generate
      - run: npm test
```

**File:** `.github/workflows/build.yml` (Docker-Build)

```yaml
name: Build

on:
  push:
    branches: [main]
    tags: ['v*']
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - name: Build Docker Image
        if: startsWith(github.ref, 'refs/tags/')
        run: |
          docker build -t wirtschaft-server:${{ github.ref_name }} .
          docker tag wirtschaft-server:${{ github.ref_name }} ghcr.io/einkreativername/wirtschaft-server:${{ github.ref_name }}
          echo "${{ secrets.GITHUB_TOKEN }}" | docker login ghcr.io -u ${{ github.actor }} --password-stdin
          docker push ghcr.io/einkreativername/wirtschaft-server:${{ github.ref_name }}
```

**Commit:** `chore(ci): add server CI workflows (lint, typecheck, test+services, build)`

## Task 3: wirtschaft-webapp Workflows (zusätzlich: Build + Vercel)

**Files:**
- Create: `.github/workflows/lint.yml` (wie shared)
- Create: `.github/workflows/typecheck.yml` (wie shared)
- Create: `.github/workflows/test.yml` (Vitest + Playwright optional)
- Create: `.github/workflows/build.yml` (vite build)

**File:** `.github/workflows/test.yml` (Webapp-spezifisch)

```yaml
name: Test

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm test
      # Optional: Playwright E2E (aktivieren wenn specs vorhanden)
      # - run: npx playwright install --with-deps
      # - run: npm run test:e2e
```

**File:** `.github/workflows/build.yml` (Vite-Build)

```yaml
name: Build

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - name: Upload dist artifact
        uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist/
```

**Commit:** `chore(ci): add webapp CI workflows (lint, typecheck, test, build)`

## Verification Checklist

- [ ] Alle 3 Repos haben `.github/workflows/lint.yml`
- [ ] Alle 3 Repos haben `.github/workflows/typecheck.yml`
- [ ] Alle 3 Repos haben `.github/workflows/test.yml`
- [ ] wirtschaft-server hat zusätzlich `build.yml` (Docker)
- [ ] wirtschaft-webapp hat zusätzlich `build.yml` (Vite)
- [ ] Push-Trigger für `main` + PR-Trigger
- [ ] Branch-Protection erzwingt Lint + Typecheck + Test als required
- [ ] CI läuft grün auf erstem Push (smoke-test sollte passieren)

## Rollback

- Falls CI-Workflow fehlerhaft: `git revert` + Branch-Protection temporär lockern
- Falls GH-Actions-Minuten aufgebraucht: lokal `bash scripts/quality/run-all.sh` als Fallback
