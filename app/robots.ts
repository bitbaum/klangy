import type { MetadataRoute } from "next";
import { brand } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/api/" },
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
