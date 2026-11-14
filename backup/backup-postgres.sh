#!/usr/bin/env bash
set -euo pipefail
mkdir -p backups
: "${DB_HOST:=localhost}" "${DB_PORT:=5432}" "${DB_NAME:=decentra_cloud}" "${DB_USER:=postgres}"
export PGPASSWORD="${DB_PASSWORD:?DB_PASSWORD required}"
file="backups/${DB_NAME}_$(date +%Y%m%d_%H%M%S).dump"
pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -Fc "$DB_NAME" > "$file"
sha256sum "$file" > "$file.sha256"
echo "$file"
