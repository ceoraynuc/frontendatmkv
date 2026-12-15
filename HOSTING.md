# Hosting the MKV frontend (git import)

Next.js app (server rendering, `next start`).

| Host | How | Settings |
|---|---|---|
| **Vercel** | Add New → Project → import `ceoraynuc/frontendatmkv` | none. Env: `BACKEND_URL=https://<backend>` and `NEXT_PUBLIC_API_URL=/api` (same-origin proxy, so logins work across two sites) |
| **Railway** | New Project → Deploy from GitHub repo | none: `npm run build`, then `npm start` (Next reads Railway's `$PORT`). Same env vars. Settings → Networking → Generate Domain |
| **Netlify** | Import from Git | none (Netlify's Next.js runtime is automatic). Same env vars |
| **Wasmer** | not tested for this Next.js server app; use Vercel or Railway |

Host the backend first (see the backend repo's HOSTING.md), then put its URL in `BACKEND_URL`.

## SEO and Google
- `src/app/layout.tsx`: title template, description, keywords, canonical, robots, Open Graph + X card (`/og.jpg`, real landing screenshot), icons, JSON-LD (`EducationalOrganization` + `WebSite`). Login / register / password pages have their own titles.
- `src/app/robots.ts` (dashboards blocked) + `src/app/sitemap.ts`.
- The site address comes from `src/lib/site.ts`: `SITE_URL` (set it for a custom domain) → Vercel production domain → Railway domain.
- After hosting: Google Search Console → add the site → verify → submit `sitemap.xml`.
