# Security

## Controls implemented
- **Passwords:** bcrypt cost 12, 8–128 chars, constant-time-ish login (dummy hash for unknown users), generic error messages.
- **Sessions:** HS256 JWT pinned to that algorithm, verified server-side and re-checked against the user table on every request; a database failure returns 5xx, never a misleading 401.
- **Authorisation:** owner / admin / per-file READ|WRITE grants enforced in the controllers; UUID path parameters validated.
- **Encryption at rest:** AES-256-GCM with a unique key and IV per file version; authenticated (tampering is detected); SHA-256 of the plaintext re-verified on download.
- **Key management:** envelope encryption via AWS KMS / Vault Transit; local master key refused in production; plaintext keys zeroed after use.
- **No secret leakage:** API serialisers whitelist file fields; wrapped keys, IVs, tags and storage keys never reach the client; 5xx messages are masked in production; `/health` exposes only booleans.
- **Malware scanning:** ClamAV INSTREAM; any unexpected scanner reply or outage **rejects** the upload.
- **Transport / headers:** Helmet defaults, strict CORS allow-list, HSTS and TLS 1.2+ in the provided nginx TLS config, `Cache-Control: no-store` on downloads, `/metrics` blocked at the gateways and token-protectable.
- **Abuse protection:** global and auth-specific rate limits, 1 MB JSON limit, configurable upload limit, single-file multipart.
- **Production guard rails:** `validateEnv()` refuses unsafe configuration when `NODE_ENV=production`.
- **Containers / Kubernetes:** non-root user, dropped capabilities, resource limits, seccomp profile; secrets only via environment from a secret manager.
- **Privacy on-chain:** only keccak256 digests are anchored.
- **Dependencies:** `multer` 2.x and a patched Next.js 14.2 line are required; run `npm audit` before release.

## Known limitations
1. **Server-side encryption, not end-to-end.** The API process sees plaintext in memory during upload and download. Operators with code-execution on the API host can read data.
2. **JWT in `localStorage`** is readable by any XSS. No refresh tokens or server-side revocation (tokens live until expiry, default 7 days). See roadmap.
3. **No email verification, password reset or 2FA.**
4. **Admins can read and delete every file** (`role = ADMIN` bypasses ownership) by design; admin accounts must be tightly controlled.
5. **Crypto-shredding vs backups:** wrapped keys persist in older database backups until those expire.
6. **Files are buffered in memory** (default max 10 MB); no per-user quota.
7. **Blockchain pipeline** is at-least-once with idempotent submission, but transaction-hash persistence before confirmation and reorg handling are not implemented (see `docs/ROADMAP.md`).
8. **Smart contract unaudited**; recorder keys are hot keys on the backend — use a dedicated low-value account.
9. **Local KMS / local storage / Hardhat keys are development conveniences only.**
10. The UI uses browser `prompt()` dialogs for sharing and has no CSP configured.

## Reporting
Report vulnerabilities privately to the maintainers (add a contact address here before publishing).
