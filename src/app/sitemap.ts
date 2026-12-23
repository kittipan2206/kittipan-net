import type { MetadataRoute } from "next";
import { profile, projects } from "@/config/profile";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...projects.map((p) => `/work/${p.id}/`), "/resume/"].map((path) => ({ url: profile.websiteUrl + path }));
}
