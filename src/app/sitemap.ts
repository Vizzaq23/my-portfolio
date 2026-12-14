import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";
import { projects, projectPath } from "@/data/projects";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/castle", "/player-stats", "/contact", ...projects.map(p => projectPath(p.id))];
  return paths.map(path => ({ url: getSiteUrl() + path }));
}
