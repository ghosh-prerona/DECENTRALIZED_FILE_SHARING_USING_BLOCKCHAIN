#!/usr/bin/env bash
# Verifies, decrypts and restores an offsite backup produced by backup-encrypt-upload.sh.
# Usage: BACKUP_PASSPHRASE=... DATABASE_URL=postgres://... ./restore-decrypt.sh backup-2026....dump.enc
set -euo pipefail
ENC="${1:?Usage: restore-decrypt.sh backup-XXXX.dump.enc (with backup-XXXX.dump.enc.sha256 alongside)}"
: "${BACKUP_PASSPHRASE:?BACKUP_PASSPHRASE required}"
: "${DATABASE_URL:?DATABASE_URL (restore target) required}"
DUMP="${ENC%.enc}"
trap 'rm -f "$DUMP"' EXIT

echo "Verifying SHA-256 checksum..."
sha256sum -c "${ENC}.sha256"
echo "Decrypting..."
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -in "$ENC" -out "$DUMP" -pass env:BACKUP_PASSPHRASE
echo "Restoring into target database..."
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" "$DUMP"
echo "Restore complete. Run the sanity checks in ops/dr/DR_PLAN.md."
