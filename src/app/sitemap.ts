import type { MetadataRoute } from "next";
import { getOptions } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const options = await getOptions();
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/residence", priority: 0.9 },
    ...options.map((o) => ({ path: `/residence/${o.slug}`, priority: 0.9 })),
    { path: "/reserve", priority: 0.9 },
    { path: "/experiences", priority: 0.8 },
    { path: "/gallery", priority: 0.7 },
    { path: "/location", priority: 0.7 },
    { path: "/contact", priority: 0.6 },
    { path: "/faq", priority: 0.5 },
    { path: "/legal/cancellation", priority: 0.3 },
    { path: "/legal/terms", priority: 0.2 },
    { path: "/legal/privacy", priority: 0.2 },
  ];
  return pages.map((p) => ({ url: new URL(p.path, site).toString(), priority: p.priority, changeFrequency: "weekly" }));
}
