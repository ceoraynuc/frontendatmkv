import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Dashboards are private (behind login): keep them out of Google.
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
