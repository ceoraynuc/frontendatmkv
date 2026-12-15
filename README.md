# MK Volunteers Portal — Frontend

Next.js (App Router, TypeScript, Tailwind CSS v4) frontend for students, volunteers and admins.
The API lives in the separate [`backendatmkv`](https://github.com/ceoraynuc/backendatmkv) repo.

> This Next.js version has breaking changes compared to older guides — read `AGENTS.md` and
> `node_modules/next/dist/docs/` before changing framework-level code.

## Setup

```bash
npm ci
cp .env.example .env.local   # then edit
npm run dev                  # http://localhost:3000
```

Run the backend on `http://localhost:4000` at the same time (see its README) and seed it with
`npm run seed` there to get one account per role.

## Environment variables

| Name | Example | Notes |
|------|---------|-------|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000/api` | Base URL of the Express API, including `/api`. Public (sent to the browser) — never put secrets in `NEXT_PUBLIC_*`. |

The API must list this site's origin in its `FRONTEND_URL` so CORS and the refresh cookie work.

## How it fits together

- `src/lib/api.ts` — the only HTTP client. Access token in memory, refresh token in an httpOnly cookie, automatic refresh on 401, typed `{ success, data } | { success, error }` results.
- `src/lib/api/endpoints.ts` / `types.ts` — typed wrappers for every endpoint.
- `src/lib/auth.tsx` — session context, `RequireAuth` route guard, role home pages.
- `src/components/ui` — shared components (Button, Card, Modal, Badge, Input, Spinner, Tabs, Toast, EmptyState, ErrorState…). Preview them at `/design-system`.
- Routes: `/dashboard/student/*`, `/dashboard/volunteer/*`, `/dashboard/admin/*`, plus shared `/dashboard/profile`, `/dashboard/settings`, `/dashboard/notifications`.
- Theme rules: `project_Conventions.md` (green and white; no `secondary-*`/`accent-*`; lucide icons only).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run build` | Production build (also type-checks) |
| `npm start` | Serve the production build |

CI (`.github/workflows/ci.yml`) runs lint, build and `npm audit` on every pull request.

## Deploying to Vercel

1. Import the repo in Vercel (framework preset: Next.js, root directory: `/`).
2. Add `NEXT_PUBLIC_API_URL` for Production (e.g. `https://api.your-domain.org/api`) and Preview.
3. Use a custom domain on the same parent domain as the API (for example `app.your-domain.org` and
   `api.your-domain.org`) so the refresh cookie is first-party and works in Safari.
4. Add the production and preview origins to the backend's `FRONTEND_URL` (comma-separated).
5. Every pull request gets a preview deploy automatically.

**No custom domain? Use the built-in proxy.** Two different `*.vercel.app` sites can't share a first-party cookie, so logins can fail in Safari/Chrome. Set `BACKEND_URL=https://<backend>.vercel.app` and `NEXT_PUBLIC_API_URL=/api` in this project's Vercel env vars: the browser calls `/api` on the frontend and Vercel forwards it to the backend (`next.config.ts` rewrites), so the cookie is first-party. Then set the backend's `FRONTEND_URL` to this site's URL.

See the backend README for the release checklist and smoke test.

## Hosting
Git import on Vercel, Railway or Netlify: see [HOSTING.md](HOSTING.md).
