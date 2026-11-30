#!/bin/sh
# Starts Postgres and PostgREST in Docker, loads the migration and the test seed, runs the
# contract tests against the app library, and cleans up. Needs Docker, curl and Node 22.15
# or later. Uses port 3901 and containers named mane-api-test-*, so it does not touch the
# local Supabase stack. Paths are relative to the app root.
set -eu
cd "$(dirname "$0")/../.."

NET=mane-api-test DB=mane-api-test-db REST=mane-api-test-rest

cleanup() {
  docker rm -f "$REST" "$DB" >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
}
trap cleanup EXIT
cleanup

echo "starting $DB"
docker network create "$NET" >/dev/null
docker run -d --name "$DB" --network "$NET" -e POSTGRES_HOST_AUTH_METHOD=trust postgres:18-alpine >/dev/null
until docker exec "$DB" pg_isready -U postgres -q; do sleep 1; done
sleep 2

echo "loading roles, migrations and test seed"
for f in tests/contract/roles.sql supabase/migrations/*.sql tests/contract/seed-test.sql; do
  docker exec -i "$DB" psql -U postgres -v ON_ERROR_STOP=1 -q < "$f"
done

echo "starting $REST on port 3901"
docker run -d --name "$REST" --network "$NET" -p 127.0.0.1:3901:3000 \
  -e PGRST_DB_URI=postgres://authenticator@"$DB":5432/postgres \
  -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon postgrest/postgrest:latest >/dev/null
until curl -sf http://127.0.0.1:3901/food_types >/dev/null; do sleep 1; done

# Dependencies come from the app root; tests/ has no package of its own.
node --import ./tests/contract/alias.mjs --test tests/contract/contract.test.js
