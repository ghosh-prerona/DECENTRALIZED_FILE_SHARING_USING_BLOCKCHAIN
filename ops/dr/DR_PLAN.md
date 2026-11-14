# Disaster recovery plan

## Scope: what must be backed up
| Asset | Where | How |
|---|---|---|
| PostgreSQL (users, file metadata, wrapped data keys, audit log, job queue) | database | `ops/backup/backup-encrypt-upload.sh` (encrypted `pg_dump`, checksum, offsite) |
| Encrypted file blobs | object storage (S3/Storj/Filebase/IPFS) | provider-side versioning / replication. **`STORAGE_PROVIDER=local` data lives in the `uploads_data` volume and must be backed up separately.** |
| Key-wrapping key | AWS KMS / Vault transit (or `LOCAL_MASTER_KEY` in dev) | provider-managed; **losing it makes every file permanently unreadable** |
| Runtime secrets | secret manager | `ops/secrets/` |
| On-chain audit anchors | blockchain | immutable; contract address recorded in secrets |

## Targets
- **RPO:** 15 minutes. The provided script is a point-in-time dump; meeting 15 min additionally requires WAL archiving / PITR on the managed PostgreSQL service (or running the script every 15 min).
- **RTO:** 2 hours for API restoration.

## Restore drill
1. Provision an isolated recovery environment (empty PostgreSQL, same KMS/Vault access, same storage bucket).
2. Download the latest `*.dump.enc` and `*.dump.enc.sha256` from the offsite location.
3. `BACKUP_PASSPHRASE=… DATABASE_URL=… bash ops/backup/restore-decrypt.sh backup-<stamp>.dump.enc`
   (verifies the checksum, decrypts, restores).
4. Run `npm run migrate` to ensure the schema is at the current version.
5. Sanity checks: `SELECT count(*) FROM users, files;` and compare with the backup record; confirm `/ready` returns 200.
6. Smoke test read-only: log in with a test account, download a known file and confirm its SHA-256 equals `contentHash`.
7. Record elapsed time and the data timestamp (achieved RTO / RPO).

Run drills at least quarterly; a backup is not considered valid merely because creation succeeded.

## Crypto-shredding and backups
Deleting a file nulls its wrapped key (`keyRef`) in the live database. **Older database backups still contain that wrapped key**, so a file is only unrecoverable once every backup that predates the deletion has expired. Set backup retention accordingly and document it in your privacy policy.
