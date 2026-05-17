#!/bin/sh
set -e

cd /app

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] Applying database schema…"
  npx prisma db push --skip-generate 2>/dev/null || npx prisma db push
fi

if [ "$RUN_DB_SEED" = "true" ]; then
  echo "[entrypoint] Seeding database…"
  npx prisma db seed || true
fi

exec "$@"
