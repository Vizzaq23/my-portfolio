const defaultSite = "https://www.quintinvizza.dev";

export function getSiteUrl(): string {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!value) return defaultSite;

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return defaultSite;
    return url.origin;
  } catch {
    return defaultSite;
  }
}
