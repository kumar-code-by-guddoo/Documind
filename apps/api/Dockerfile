# ── Build stage ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

RUN npm install -g pnpm@9

WORKDIR /app
COPY package.json pnpm-workspace.yaml* ./
COPY apps/api/package.json ./apps/api/
RUN pnpm install --frozen-lockfile --filter api

COPY apps/api ./apps/api
RUN pnpm --filter api build

# ── Production stage ──────────────────────────────────────────────────────────
FROM node:20-alpine AS runner

WORKDIR /app

COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules

EXPOSE 3001
ENV NODE_ENV=production

USER node
CMD ["node", "dist/main"]
