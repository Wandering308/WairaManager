# syntax=docker/dockerfile:1

# Production image for WairaManager. Two targets:
#   runner   (default) -> the Next.js standalone server, small and without dev tools
#   migrator           -> dependencies only (no Next build) to run `prisma migrate deploy` and the seed
# See docker-compose.prod.yml for how they are wired together.

ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

# Dependencies (postinstall runs `prisma generate`, so the schema and config must be present)
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma
RUN pnpm install --frozen-lockfile

# One-off jobs: migrations and seed. Built from deps, so it neither waits for nor carries the
# Next build (seed.ts only needs the generated Prisma client, which postinstall already made).
FROM deps AS migrator
ENV NODE_ENV=production
CMD ["pnpm", "exec", "prisma", "migrate", "deploy"]

# Build
FROM deps AS build
COPY . .
RUN pnpm build

# Runtime
FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    STORAGE_DIR=/app/storage

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p /app/storage && chown node:node /app/storage

USER node
EXPOSE 3000
VOLUME ["/app/storage"]
CMD ["node", "server.js"]
