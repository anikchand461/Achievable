import type { MetadataRoute } from "next";
import { SHELVES } from "@/data/shelves";
import { RESOURCES } from "@/data/resources";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://campushive.local";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/explore",
    "/paths",
    "/campus",
    "/this-week",
    "/hackathons",
    "/programs",
    "/submit",
    "/saved",
    "/about",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
  }));

  const shelfRoutes = SHELVES.map((s) => ({
    url: `${BASE_URL}/s/${s.slug}`,
    lastModified: new Date(),
  }));

  const resourceRoutes = RESOURCES.map((r) => ({
    url: `${BASE_URL}/r/${r.slug}`,
    lastModified: new Date(r.addedAt),
  }));

  return [...staticRoutes, ...shelfRoutes, ...resourceRoutes];
}
