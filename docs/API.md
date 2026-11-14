# API reference

Base URL: `http://localhost:5000` (direct) or `/backend` (through the Docker nginx gateway). All bodies are JSON unless noted.
Authenticated routes need `Authorization: Bearer <token>`. Errors have the shape `{ "message": "…" }` (500s also include `requestId`).
Path parameters named `:id` / `:userId` must be UUIDs, otherwise the API answers `400 Invalid identifier.`

## Auth
| Method & path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` (password 8–128 chars) | `201 { user, token }` | `400` validation, `409` email taken, `429` rate limit |
| `POST /api/auth/login` | `{ email, password }` | `200 { user, token }` | `401` invalid credentials, `429` |
| `GET /api/auth/me` | – | `200 { user }` | `401` |

`user` = `{ id, name, email, role }`. Registration always creates role `USER`; admins are created with `npm run create-admin`.

## Files
A *file* in responses contains only: `id, originalName, mimeType, size, cid, storageProvider, encryptionAlgorithm, contentHash, status, UserId, createdAt, updatedAt` (+ `permission` for shared files). Keys, IVs, auth tags and storage keys are never returned.

| Method & path | Notes | Success | Errors |
|---|---|---|---|
| `GET /api/files` | Own and shared active files | `200 { owned: File[], shared: File[] }` | |
| `POST /api/files/upload` | `multipart/form-data`, field `file` | `201 { file }` | `400` no file, `413` too large, `422` malware detected, `5xx` scanner/storage/KMS failure (fails closed) |
| `GET /api/files/:id` | READ access | `200 { file }` | `404` |
| `GET /api/files/:id/download` | READ access; decrypts and verifies SHA-256 | `200` bytes (`Content-Disposition: attachment`) | `404`, `410` key destroyed, `500` integrity failure |
| `PUT /api/files/:id` | WRITE access (owner/admin/WRITE grant); multipart `file` replaces content and rotates the data key | `200 { file }` | `403`, `400`, `422` |
| `DELETE /api/files/:id` | Owner or admin; destroys the key (crypto-shred) and removes the blob | `200` | `403`, `404` |
| `POST /api/files/:id/share` | Owner/admin. `{ email, permission: "READ"\|"WRITE" }` (upsert) | `200` | `400`, `404` |
| `GET /api/files/:id/access` | Owner/admin | `200 { permissions: [{ id, permission, UserId, User:{id,name,email} }] }` | `404` |
| `DELETE /api/files/:id/access/:userId` | Owner/admin | `200` | `404` |

## Audit
`GET /api/audit/me` → `200 { logs: AuditLog[] }` (latest 100 of the caller's events; includes `blockchainTxHash` once anchored).

## Governance (role `ADMIN`)
| Method & path | Body | Success |
|---|---|---|
| `POST /api/governance/proposals` | `{ action, target (0x address), value (wei, digits), data (0x hex), metadata? }` | `201` — `{ enabled:false, status:"NOT_CONFIGURED", id, transaction }` when Safe is not configured (draft stored), otherwise `{ enabled:true, status:"PROPOSED", id, safeTxHash, proposalUrl }` |
| `GET /api/governance/proposals` | – | `200 { actions: GovernanceAction[] }` |

Non-admins receive `403`.

## Operational
| Path | Purpose |
|---|---|
| `GET /health` | Liveness + non-sensitive configuration flags |
| `GET /ready` | Readiness: PostgreSQL (and Redis when configured); `503` if unavailable |
| `GET /metrics` | Prometheus metrics; requires `Authorization: Bearer $METRICS_TOKEN` when set. Not exposed by the provided nginx configs |

Rate limits: 500 requests / 15 min per IP on `/api`; 20 / 15 min on login and register (`RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`).

## Audit actions
`USER_REGISTERED`, `USER_LOGGED_IN`, `FILE_UPLOADED_ENCRYPTED`, `FILE_UPDATED_ENCRYPTED`, `FILE_DOWNLOADED_AND_DECRYPTED`, `FILE_SHARED`, `FILE_ACCESS_REVOKED`, `FILE_DELETED_AND_KEY_REVOKED`.
Upload / update / share / revoke / delete are also anchored on-chain.
