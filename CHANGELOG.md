# Changelog

## 1.0.0 — submission-ready release (from "Phase 7")

### Added
- Database migrations (`db/`), `npm run migrate`; `.env.example`, `npm run setup`, `npm run create-admin`.
- Solidity source for `FileEventRegistry` (previously referenced but missing), Hardhat tests, deploy script, local-chain scripts.
- Dockerfiles for API and frontend (previously referenced but missing), healthchecks, upload volume, working full-stack compose, self-contained e2e compose.
- Real end-to-end suite and many unit/integration tests (crypto, KMS, storage, ClamAV protocol, env validation, hashing, auth/validation).
- Kubernetes: migration job, frontend deployment, resource limits and security contexts; full ExternalSecret example.
- CI workflow, `.gitignore`, `.dockerignore`, restore-from-encrypted-backup script, README, API / architecture / security / roadmap docs.
- Frontend: access list and revoke UI, governance proposal form, automatic logout on expired session, favicon.

### Fixed
- **Security:** API responses leaked `keyRef`, IV, auth tag and storage keys — now whitelisted.
- **Security:** ClamAV `ERROR` replies (e.g. size limit) were treated as clean — scanner now fails closed.
- **Data loss:** a failure while cleaning up the old version during `PUT /files/:id` rolled back the new, already-committed blob and key.
- `keyRef` was `VARCHAR(255)`; AWS KMS wrapped keys can exceed that — now `TEXT`.
- Stale-job recovery used `Date.now` (function) instead of `Date.now()`; jobs could be double-processed by concurrent workers (now atomically claimed); disabled blockchain mode burned retry attempts.
- Unauthenticated `/metrics`; stack traces/messages leaked in production 5xx; malformed JSON returned 500; invalid UUIDs returned 500; DB errors surfaced as 401.
- Downloading `application/json` files failed in the UI; admin page showed `undefined` (wrong field name); navbar hydration mismatch.
- `NEXT_PUBLIC_API_URL` was passed at runtime although Next.js inlines it at build time.
- `package.json` named/versioned as "backend 6.0.0"; `/health` reported `phase: 4`; unused `clamdjs` dependency; `hardhat.config.js` incompatible with an ESM package (now `.cjs`).
- Tracing module was never started; e2e skeleton threw instead of skipping; test env restore replaced `process.env`.

### Changed
- Production now additionally requires remote storage, a ≥ 32-char `JWT_SECRET`, `CLIENT_URL` and a deployed contract.
- Auth rate limit applies to register as well as login (default 20 / 15 min, configurable).
- Dependencies: `multer` → 2.x, `next` → ^14.2.25, `sequelize-cli` moved to runtime dependencies (used by the migrate container).
- The blockchain-resilience spec was moved to `docs/ROADMAP.md` and clearly marked as not implemented.
