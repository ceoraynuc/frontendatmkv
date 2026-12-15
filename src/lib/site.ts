// Public address of the site, worked out at build time so canonical links,
// Open Graph and the sitemap are right on any host:
// SITE_URL (custom domain) → Vercel production domain → Railway domain → default.
const fromEnv =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.RAILWAY_PUBLIC_DOMAIN && `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`) ||
  "https://frontendatmkv.vercel.app";

export const SITE_URL = fromEnv.replace(/\/+$/, "");
