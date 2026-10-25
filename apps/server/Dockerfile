# WIRtschaft 2.0 — Server Dockerfile (Railway-kompatibel)
#
# Stage 1: TypeScript-Build (volle Deps inkl. devDeps)
# Stage 2: Runtime-Image (prod deps, dist, SQL; tsx nur für optionale Seeds)
#
# Build context: monorepo root (apps/server + packages/shared)
# Build:        docker build -t wirtschaft-server -f apps/server/Dockerfile .
#
# Railway erkennt dieses Dockerfile automatisch via railway.toml.
# Start:        node dist/index.js   (nach Migrations via start.sh)

# ---------- Stage 1: Build ----------
FROM node:22-alpine AS build

# pnpm via corepack (pnpm@10.x, wie in package.json#packageManager)
RUN corepack enable && corepack prepare pnpm@10.30.0 --activate

WORKDIR /repo

# Monorepo-Manifeste zuerst (besseres Docker-Layer-Caching)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/

# Nur prod-deps der server-relevanten Pakete installieren (fürs Bauen muss
# @types/* + typescript dabei sein, also full install)
RUN pnpm install --frozen-lockfile --filter "@wirtschaft/server..." --filter "@wirtschaft/shared..."

# Source kopieren
COPY packages/shared/ packages/shared/
COPY apps/server/ apps/server/

# Build (TypeScript → dist/)
WORKDIR /repo/apps/server
RUN pnpm run build

# ---------- Stage 2: Runtime ----------
FROM node:22-alpine AS runtime

RUN corepack enable && corepack prepare pnpm@10.30.0 --activate
RUN apk add --no-cache tini wget
# tsx ist devDependency und fehlt im --prod-Install. Nur die Demo-Seeds brauchen es.
RUN npm install -g tsx@4.23.1

WORKDIR /app

# Prod-deps neu installieren (kleineres Image)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
RUN pnpm install --frozen-lockfile --prod --filter "@wirtschaft/server..." --filter "@wirtschaft/shared..."

# Kompilierte Migration (dist/db/migrate.js) plus SQL-Dateien.
# Seeds (SEED_DEMO_DATA) laufen weiter über tsx gegen src/db.
COPY --from=build /repo/apps/server/dist apps/server/dist
COPY --from=build /repo/apps/server/migrations apps/server/migrations
COPY --from=build /repo/apps/server/src/db apps/server/src/db
COPY --from=build /repo/apps/server/scripts apps/server/scripts
# @wirtschaft/shared hat main: "./src/index.ts" (kein Build-Output nötig)
COPY --from=build /repo/packages/shared/src packages/shared/src
COPY apps/server/start.sh /app/apps/server/start.sh

# Healthcheck (Railway nutzt bevorzugt HTTP, das hier ist fallback)
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3001}/health || exit 1

WORKDIR /app/apps/server

# Tini = PID 1 + Signal-Forwarding (Railway stop / restart)
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "start.sh"]
