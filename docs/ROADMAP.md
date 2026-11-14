# Roadmap / hardening backlog

These items are **designed but not implemented**. They are listed here so the current behaviour is not overstated.

## Blockchain resilience (anchoring pipeline)
Currently implemented: durable job queue in PostgreSQL, atomic job claiming, exponential back-off with a retry cap,
recovery of jobs stuck in `PROCESSING`, idempotent submission (the contract rejects duplicate event hashes and the worker checks
`recorded()` first), and a configurable confirmation count (`BLOCKCHAIN_CONFIRMATIONS`). `blockchainFinalityService.js` provides the
confirmation-depth maths but is not yet wired into the worker.

Planned:
- Persist the submitted transaction hash/nonce **before** waiting for the receipt, so a worker crash cannot cause a duplicate submission.
- Recover `SENT`/pending jobs after restart by querying the transaction receipt.
- Require a configurable finality depth before marking a job final; re-query the block hash of finalised receipts and mark `REORGED` + reconcile if it changes.
- Replacement/fee-bump policy for stuck transactions (never blindly re-broadcast the same nonce).

## Product / security
- Move the JWT from `localStorage` to an `HttpOnly; Secure; SameSite` cookie with refresh-token rotation and server-side revocation.
- Email verification, password reset, optional TOTP 2FA.
- Streaming (chunked) encryption and upload for files larger than memory-friendly sizes; per-user quotas.
- Content-Security-Policy for the frontend; strict `connect-src` to the API origin.
- Replace `prompt()` based sharing in the UI with a proper dialog and user search.
- Independent audit of `FileEventRegistry` before any mainnet deployment.
