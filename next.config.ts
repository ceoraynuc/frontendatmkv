import type { NextConfig } from "next";

// Optional same-origin API proxy (recommended on Vercel without a custom domain).
// Set BACKEND_URL=https://<backend>.vercel.app and NEXT_PUBLIC_API_URL=/api:
// the browser then calls /api on this site and Vercel forwards it to the backend,
// so the login cookie stays first-party (Safari and Chrome block third-party
// cookies between two different *.vercel.app sites).
const backend = process.env.BACKEND_URL?.replace(/\/$/, "");

const nextConfig: NextConfig = {
  async rewrites() {
    return backend ? [{ source: "/api/:path*", destination: `${backend}/api/:path*` }] : [];
  },
};

export default nextConfig;
