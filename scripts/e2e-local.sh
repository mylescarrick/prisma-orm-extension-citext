#!/usr/bin/env bash
# Runs the e2e suite against the local Postgres, in a database it drops and recreates every time.
# It ignores any DATABASE_URL in the environment, so it can only ever touch citext_e2e on localhost.
set -euo pipefail

server=postgresql://postgres:pg@localhost:5432

# C collation makes plain text case-sensitive, so only citext can pass the checks.
psql "$server/postgres" --quiet --set ON_ERROR_STOP=1 \
  -c 'DROP DATABASE IF EXISTS citext_e2e WITH (FORCE)' \
  -c "CREATE DATABASE citext_e2e TEMPLATE template0 ENCODING 'UTF8' LOCALE 'C'"

DATABASE_URL="$server/citext_e2e" exec bash "$(dirname "$0")/e2e.sh"
