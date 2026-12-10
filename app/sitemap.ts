import type { MetadataRoute } from "next"
import { STUDIO } from "@/lib/seo"

export const dynamic = "force-static"

// The site is one page now; every old address redirects to it.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: STUDIO.url, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }]
}
