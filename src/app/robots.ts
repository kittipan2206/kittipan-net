import type { MetadataRoute } from "next";
import { profile } from "@/config/profile";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/api/", "/unlock/"] }, sitemap: `${profile.websiteUrl}/sitemap.xml` };
}
