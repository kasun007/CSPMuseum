#!/bin/sh
# First run: load data/seed into the database (SQLite in the db volume, or the Postgres/Supabase DATABASE_URL).
# The seed upserts by slug, so SEED=1 re-runs it safely on later starts.
set -e
if [ -z "$PAYLOAD_SECRET" ]; then
  echo "PAYLOAD_SECRET is not set. Put it in .env (openssl rand -hex 32)." >&2
  exit 1
fi
case "$DATABASE_URL" in
  file:*) DB_FILE="${DATABASE_URL#file:}"; [ -f "$DB_FILE" ] || SEED=1 ;;
esac
if [ "$SEED" = "1" ]; then
  echo "Seeding the database from data/seed…"
  # Payload only creates/updates tables itself outside production, so the seed runs in development mode
  NODE_ENV=development pnpm seed
fi
exec "$@"
