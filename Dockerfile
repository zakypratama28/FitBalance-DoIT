FROM node:22-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS migrator
COPY --from=deps /app/node_modules ./node_modules
COPY drizzle ./drizzle
COPY scripts/docker-start.mjs ./scripts/docker-start.mjs
CMD ["node", "scripts/docker-start.mjs"]

FROM base AS seeder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
CMD ["./node_modules/.bin/tsx", "scripts/import-foods.ts"]

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN addgroup -S nodejs -g 1001 && adduser -S nextjs -u 1001
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
