#!/bin/sh
# Runs the client library against the local Supabase stack, then puts the database back:
#   1. reset the database to the migrations only,
#   2. load the contract test seed,
#   3. run the contract tests with the app's real Supabase client,
#   4. check Storage (public read, no anonymous upload),
#   5. reset again so the development seed is restored.
# Needs the local stack running (npx supabase start) and Node 22.15 or later.
set -eu
cd "$(dirname "$0")/.."

DB_CONTAINER=supabase_db_makan-mane

# `supabase status -o env` prints KEY="value" lines, plus a plain-text line about stopped
# services. Keep only the variables used below.
eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY|DB_URL)=')"

if [ -z "${API_URL:-}" ] || [ -z "${ANON_KEY:-}" ] || [ -z "${DB_URL:-}" ]; then
  echo "The local Supabase stack is not running. Start it first: npx supabase start" >&2
  exit 1
fi

export VITE_SUPABASE_URL="$API_URL"
export VITE_SUPABASE_ANON_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"

# Restore the development seed whatever happens, so a failed run still leaves the app usable.
restore() {
  echo "restoring the development seed"
  npx supabase db reset >/dev/null || echo "warning: could not restore the seed; run: npx supabase db reset"
}
trap restore EXIT

echo "resetting the database without the development seed"
npx supabase db reset --no-seed

echo "loading the contract test seed"
if command -v psql >/dev/null 2>&1; then
  psql "$DB_URL" -v ON_ERROR_STOP=1 -q -f tests/contract/seed-test.sql
else
  docker exec -i "$DB_CONTAINER" psql -U postgres -v ON_ERROR_STOP=1 -q < tests/contract/seed-test.sql
fi

echo "running the contract tests against the local stack"
node --test tests/contract/contract.test.js

echo "running the Storage tests against the local stack"
node --test tests/contract/storage.test.js
