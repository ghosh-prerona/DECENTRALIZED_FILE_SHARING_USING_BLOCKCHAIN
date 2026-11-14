# Submission checklist

## Before you submit — fill in the project-specific details
- [ ] Add a `LICENSE` file (none is included) and set a security contact in `docs/SECURITY.md`.
- [ ] Put your name / team / course or programme in `README.md` if required.
- [ ] Replace `ghcr.io/REPLACE_ME/...` (k8s manifests) and `example.com` hosts (`k8s/ingress.yaml`) if you will show a cluster deployment.
- [ ] Run `npm install` in the root **and** in `frontend/`, then commit both `package-lock.json` files (reproducible builds, `npm ci` in CI/Docker).
- [ ] Run `npm audit` in both packages and review the output.
- [ ] Make sure `.env` is not committed (it is git-ignored). Never commit real keys.

## Verify locally (≈10 minutes)
```bash
npm install && npm test                                   # unit + integration, no services needed
npm run test:contracts                                    # smart contract tests
(cd frontend && npm install && npm run typecheck && npm run build)
npm run setup
docker compose -f docker-compose.yml -f docker-compose.fullstack.yml up --build   # then open http://localhost
npm run test:e2e                                          # full lifecycle incl. ClamAV (Docker required)
```

## Suggested demo script (5 minutes)
1. Register **alice** and **bob** (two browsers/profiles). Create an admin with `create-admin` and show the Admin page.
2. Alice uploads a file → show that the table has no key material; show the ciphertext on disk (`uploads_data` volume / `docker compose exec api ls uploads`) is unreadable.
3. Alice downloads it (content identical) → Bob cannot (404).
4. Alice shares with Bob (READ) → Bob downloads; Bob cannot delete. Alice upgrades to WRITE → Bob replaces the content. Alice opens **Access** and revokes Bob → Bob’s next download fails.
5. Alice deletes the file → download returns 404; the audit list shows `FILE_DELETED_AND_KEY_REVOKED`.
6. (Optional) With the local chain running: show `blockchainTxHash` on audit rows and `recorded()` on the contract. Upload the EICAR test string with scanning enabled → rejected (422).

## What was verified in preparation of this package
- All JavaScript/CJS files pass `node --check`; all YAML, JSON and shell scripts parse/validate; the frontend parses under `tsc` (type-resolution errors for uninstalled packages only).
- Unit tests that need no dependencies were **executed and pass** (environment validation, AES-GCM, local KMS, storage incl. path traversal, ClamAV protocol with a fake daemon, serialisers, finality maths).
- Not executable in the preparation environment (no network / Docker): `npm install`, API integration tests, migrations against PostgreSQL, contract compile/tests, Docker builds, the e2e suite and the Next.js build. They are wired into CI and the scripts above — run them once locally before submitting and fix anything environment-specific.

## Known limitations to mention honestly
See `docs/SECURITY.md#known-limitations` and `docs/ROADMAP.md`.
