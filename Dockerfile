FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --legacy-peer-deps --no-fund --no-audit

FROM deps AS migrate
COPY drizzle.config.ts ./
COPY drizzle ./drizzle
COPY src ./src
COPY scripts ./scripts
COPY tsconfig.json ./
USER node
CMD ["npm","run","db:migrate"]

FROM deps AS build
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_TELEMETRY_DISABLED=1 DOCKER_BUILD=1
COPY . .
RUN BETTER_AUTH_SECRET="$(node -p 'require("crypto").randomBytes(32).toString("hex")')" BETTER_AUTH_URL="$NEXT_PUBLIC_SITE_URL" npm run build

FROM node:22-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p uploads/private .next/cache && chown -R node:node uploads .next/cache
USER node
EXPOSE 3000
CMD ["node","server.js"]

