#!/usr/bin/env bash
set -euo pipefail
file="${1:?Usage: restore-postgres.sh backup.dump}"
: "${DB_HOST:=localhost}" "${DB_PORT:=5432}" "${DB_NAME:=decentra_cloud}" "${DB_USER:=postgres}"
export PGPASSWORD="${DB_PASSWORD:?DB_PASSWORD required}"
pg_restore -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" --clean --if-exists "$file"
