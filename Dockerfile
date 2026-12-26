FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
RUN corepack enable
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 storefront
COPY --from=builder /app/public ./public
# Owned by the app user so refreshed pages can be saved to disk (they failed with EACCES as root).
COPY --from=builder --chown=storefront:nodejs /app/.next/standalone ./
COPY --from=builder --chown=storefront:nodejs /app/.next/static ./.next/static
USER storefront
EXPOSE 3000
CMD ["node", "server.js"]
