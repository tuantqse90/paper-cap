# Paper Cap as one container: the Next.js standalone server. Build context: the repository root.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The public address goes into share cards and embed code, so it is fixed at build time.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3210
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3210 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# Read at run time: the fonts of the share cards, and the snapshots the boards start from.
COPY --from=build /app/assets ./assets
COPY --from=build /app/data/seed ./data/seed
RUN mkdir -p .cache && chown -R node:node .cache
USER node
EXPOSE 3210
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3210/api/health || exit 1
CMD ["node", "server.js"]
