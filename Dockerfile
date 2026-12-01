# CSP Virtual Museum: Next.js + Payload, with the three.js museum served from /museum.
# Build:  docker compose build      Run: docker compose up      (see docs/docker.md)

FROM node:24-bookworm-slim AS base
RUN npm install -g pnpm@12.23.0
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---- dependencies (cached until package.json / the lockfile change) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# ---- build: seed a throwaway SQLite database (pages read it while building), then next build ----
FROM deps AS build
COPY . .
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    PAYLOAD_SECRET=build-only-not-a-secret-000000000000 \
    DATABASE_URL=file:/tmp/build.db \
    CI=1
RUN pnpm seed && pnpm build && rm -rf media /tmp/build.db*

# ---- run ----
FROM base AS run
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 \
    DATABASE_URL=file:/app/db/csp.db
COPY --from=build /app /app
RUN mkdir -p /app/db /app/media && chown -R node:node /app/db /app/media
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
USER node
EXPOSE 3000
VOLUME ["/app/db", "/app/media"]
ENTRYPOINT ["entrypoint.sh"]
CMD ["pnpm", "start"]
