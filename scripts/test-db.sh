#!/usr/bin/env bash
# Aplica as migrations em um banco Postgres descartável e roda os testes de regras/RLS.
# Uso: DATABASE_URL=postgres://postgres@localhost:5432/postgres ./scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?Defina DATABASE_URL apontando para um Postgres local descartável}"
DB="reis_iphones_test_$$"
psql "$DATABASE_URL" -q -c "create database $DB"
TEST_URL="${DATABASE_URL%/*}/$DB"
trap 'psql "$DATABASE_URL" -q -c "drop database if exists $DB with (force)"' EXIT
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql supabase/seed.sql; do
  psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f "$f"
done
psql "$TEST_URL" -q -v ON_ERROR_STOP=1 -f supabase/tests/10_rules.sql
