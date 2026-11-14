# Architecture

```mermaid
flowchart LR
  B[Browser] --> N[nginx]
  N -->|/| F[Next.js frontend]
  N -->|/backend| A[Express API]
  A --> P[(PostgreSQL)]
  A --> R[(Redis)]
  A --> C[ClamAV]
  A --> K[KMS / Vault]
  A --> S[(S3 / IPFS / local storage)]
  A -->|enqueue| Q[(blockchain_jobs)]
  W[Blockchain worker] --> Q
  W --> E[FileEventRegistry contract]
  A -.proposal.-> G[Safe multisig]
  G -.owner of.-> E
```

## Upload and download

```mermaid
sequenceDiagram
  participant U as Client
  participant A as API
  participant C as ClamAV
  participant K as KMS
  participant S as Storage
  participant D as PostgreSQL
  U->>A: POST /api/files/upload (file)
  A->>C: INSTREAM scan (fails closed)
  A->>A: random 256-bit data key + IV, AES-256-GCM encrypt, SHA-256(plaintext)
  A->>K: wrap data key
  A->>S: store ciphertext only
  A->>D: file row (wrapped key, IV, tag, hash) + audit log + blockchain job
  A-->>U: 201 public file metadata (no key material)
  U->>A: GET /api/files/:id/download
  A->>D: authorise (owner / admin / permission)
  A->>S: fetch ciphertext
  A->>K: unwrap data key
  A->>A: decrypt, verify SHA-256, zero the key buffer
  A-->>U: plaintext bytes
```

If any step after encryption fails, the API removes the stored blob and discards the key (no orphans). On update, the new blob/key are committed first and the previous ones cleaned up best-effort, so a cleanup failure can never destroy a committed update.

## Key lifecycle (envelope encryption)
1. One random data key per file version. Plaintext keys exist only in process memory and are zeroed after use.
2. The wrapped key (`keyRef`, prefixed `local:` / `aws-kms:` / `vault:`) is stored in the `files` row; the master key never leaves KMS/Vault (or `LOCAL_MASTER_KEY` in dev).
3. Delete → `keyRef = NULL`, status `DELETED`, blob removed. Without the wrapped key the ciphertext cannot be decrypted (see backup caveat in `ops/dr/DR_PLAN.md`).

## Audit trail
`logAudit()` writes an `audit_logs` row and, for sensitive actions, a `blockchain_jobs` row in the same flow. The worker claims jobs atomically, calls `recordEvent` on `FileEventRegistry`, and writes the tx hash / block number back to the audit row. Retries use exponential back-off (cap 1 h, 5 attempts); jobs stuck in `PROCESSING` for 10 min are recovered. The event hash is `keccak256(fileHash, eventTypeHash, actorHash, contentHash, timestamp)` — deterministic, so resubmission is idempotent (the contract rejects duplicates). Only hashes are stored on-chain; no names, e-mails or content.

## Data model

```mermaid
erDiagram
  users ||--o{ files : owns
  users ||--o{ permissions : receives
  files ||--o{ permissions : grants
  users ||--o{ audit_logs : acts
  files ||--o{ audit_logs : concerns
  audit_logs ||--o| blockchain_jobs : anchors
  users ||--o{ governance_actions : proposes
```

Schema is managed by `db/migrations` (sequelize-cli); the application never calls `sync()`.

## Smart contract
`contracts/FileEventRegistry.sol`: append-only `recorded[eventHash]`, `recordEvent` restricted to authorised recorders, `setRecorder` / `transferOwnership` restricted to the owner (intended to be a Safe multisig). Custom errors; no external calls; no funds held.

## Frontend
Next.js 14 App Router, TypeScript, no UI framework. `lib/api.ts` centralises requests (`NEXT_PUBLIC_API_URL`, auto-logout on 401, `raw` mode for binary downloads). Pages: login, register, dashboard (upload / download / share / access list & revoke / delete / audit), admin (health + governance proposals).
