# DecentraCloud Frontend

Next.js 14 (App Router, TypeScript) client for the DecentraCloud Express API.

```bash
cp .env.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev                    # http://localhost:3000
npm run typecheck && npm run build
```

- `NEXT_PUBLIC_API_URL` is **inlined at build time**. For Docker use the build arg
  (`docker build --build-arg NEXT_PUBLIC_API_URL=/backend .`); the compose overlay already does this.
- The backend must list the frontend origin in `CLIENT_URL` unless both are served from one origin (nginx gateway).
- Pages: `/login`, `/register`, `/dashboard` (files, sharing, access, audit), `/admin` (health, governance; ADMIN only).
