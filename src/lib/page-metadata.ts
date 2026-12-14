import type { Metadata } from "next";
import { getSiteUrl } from "./site-url";

export function pageMetadata(path: string, title: string, description: string, image = "home"): Metadata {
  const url = new URL(path, getSiteUrl());
  const name = path === "/" ? title : `${title} · Quintin Vizza`;
  const preview = {
    url: new URL(`/projects/preview/${image}`, url),
    width: 1200, height: 630, alt: name,
  };
  return {
    title: { absolute: name },
    description,
    alternates: { canonical: url },
    openGraph: { title: name, description, url, type: "website", locale: "en_US", siteName: "Quintin Vizza", images: [preview] },
    twitter: { card: "summary_large_image", title: name, description, images: [preview] },
  };
}
