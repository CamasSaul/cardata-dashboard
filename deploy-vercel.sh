#!/usr/bin/env bash
# Despliega el dashboard en Vercel (producción).
#
# Requiere:
#   VERCEL_TOKEN   - token de Vercel (https://vercel.com/account/tokens)
#   DATABASE_URL   - cadena de conexión de Neon (pooler, ?sslmode=require)
#
# Uso:
#   VERCEL_TOKEN=xxx DATABASE_URL='postgresql://...?sslmode=require' ./deploy-vercel.sh
set -euo pipefail

: "${VERCEL_TOKEN:?Falta VERCEL_TOKEN}"
: "${DATABASE_URL:?Falta DATABASE_URL (cadena de conexión de Neon)}"

cd "$(dirname "$0")"

# Vincula/crea el proyecto sin interacción y despliega a producción.
npx --yes vercel@latest deploy --prod \
  --token "$VERCEL_TOKEN" \
  --yes \
  --name "${VERCEL_PROJECT_NAME:-cardatascraper-dashboard}" \
  --env "DATABASE_URL=$DATABASE_URL"

echo
echo "Listo. En Vercel → Settings → Environment Variables confirma DATABASE_URL,"
echo "y redespliega si hace falta. Endpoint de salud: <URL>/api/health"
