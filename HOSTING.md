# Hosting the MKV frontend (git import)

Next.js app (server rendering, `next start`).

| Host | How | Settings |
|---|---|---|
| **Vercel** | Add New → Project → import `ceoraynuc/frontendatmkv` | none. Env: `BACKEND_URL=https://<backend>` and `NEXT_PUBLIC_API_URL=/api` (same-origin proxy, so logins work across two sites) |
| **Railway** | New Project → Deploy from GitHub repo | none: `npm run build`, then `npm start` (Next reads Railway's `$PORT`). Same env vars. Settings → Networking → Generate Domain |
| **Netlify** | Import from Git | none (Netlify's Next.js runtime is automatic). Same env vars |
| **Wasmer** | not tested for this Next.js server app; use Vercel or Railway |

Host the backend first (see the backend repo's HOSTING.md), then put its URL in `BACKEND_URL`.
