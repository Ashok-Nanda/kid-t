# Kid T — Production Multi-Stage Dockerfile for Next.js Admin Panel (@kid-t/admin-panel)
# Build from repository root:
#   docker build -f infrastructure/docker/admin-panel.Dockerfile -t kid-t-admin-panel:latest .

FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY services/api/package.json services/api/
COPY apps/admin-panel/frontend/package.json apps/admin-panel/frontend/

RUN npm ci --workspace @kid-t/shared --workspace @kid-t/admin-panel

COPY packages/shared ./packages/shared
COPY apps/admin-panel/frontend ./apps/admin-panel/frontend

ARG NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm --workspace @kid-t/shared run build \
 && npm --workspace @kid-t/admin-panel run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/admin-panel/frontend/package.json ./apps/admin-panel/frontend/package.json
COPY --from=builder /app/apps/admin-panel/frontend/.next ./apps/admin-panel/frontend/.next
COPY --from=builder /app/apps/admin-panel/frontend/public ./apps/admin-panel/frontend/public

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ || exit 1

CMD ["npm", "--workspace", "@kid-t/admin-panel", "run", "start"]
