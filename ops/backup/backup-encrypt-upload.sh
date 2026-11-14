#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL required}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE required}"
: "${OFFSITE_URI:?OFFSITE_URI required, e.g. s3://bucket/prefix}"

STAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUT="backup-${STAMP}.dump"

cleanup() {
  echo "Cleaning up temporary unencrypted and encrypted backup files..."
  rm -f "$OUT" "${OUT}.enc" "${OUT}.enc.sha256"
}
trap cleanup EXIT

echo "Starting PostgreSQL database backup..."
pg_dump -Fc "$DATABASE_URL" -f "$OUT"

echo "Encrypting dump with AES-256-CBC (PBKDF2 salt derivation)..."
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 -in "$OUT" -out "${OUT}.enc" -pass env:BACKUP_PASSPHRASE

echo "Computing SHA-256 checksum of encrypted archive..."
sha256sum "${OUT}.enc" > "${OUT}.enc.sha256"

echo "Uploading encrypted backup and checksum to offsite storage (${OFFSITE_URI})..."
aws s3 cp "${OUT}.enc" "$OFFSITE_URI/${OUT}.enc"
aws s3 cp "${OUT}.enc.sha256" "$OFFSITE_URI/${OUT}.enc.sha256"

echo "Backup, encryption, and offsite upload completed successfully."
