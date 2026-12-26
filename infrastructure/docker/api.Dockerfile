# Kid T — Production Multi-Stage Dockerfile for NestJS API (@kid-t/api)
# Build from repository root:
#   docker build -f infrastructure/docker/api.Dockerfile -t kid-t-api:latest .

FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY services/api/package.json services/api/
COPY apps/admin-panel/frontend/package.json apps/admin-panel/frontend/

RUN npm ci --workspace @kid-t/shared --workspace @kid-t/api

COPY packages/shared ./packages/shared
COPY services/api ./services/api

RUN npm --workspace @kid-t/shared run build \
 && npm --workspace @kid-t/api run prisma:generate \
 && npm --workspace @kid-t/api run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/services/api/package.json ./services/api/package.json
COPY --from=builder /app/services/api/dist ./services/api/dist
COPY --from=builder /app/services/api/prisma ./services/api/prisma

USER node
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-4000}/api/v1/health || exit 1

CMD ["sh", "-c", "npx prisma migrate deploy --schema services/api/prisma/schema.prisma && node services/api/dist/main.js"]
