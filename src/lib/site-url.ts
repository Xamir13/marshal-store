/**
 * Canonical site origin shared by metadata, robots.txt, and sitemap.xml.
 *
 * Configure NEXT_PUBLIC_APP_URL to the public production origin. Vercel's
 * production/system URLs are safe fallbacks for deployments where it is not set.
 */
const LOCAL_ORIGIN = "http://localhost:3000";

function normalizeOrigin(value?: string | null): string | undefined {
  if (!value?.trim()) return undefined;

  try {
    const candidate = value.trim();
    const url = new URL(
      candidate.startsWith("http://") || candidate.startsWith("https://")
        ? candidate
        : `https://${candidate}`
    );

    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

export function getSiteUrl(): string {
  return (
    normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL) ??
    normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    normalizeOrigin(process.env.VERCEL_URL) ??
    (process.env.NODE_ENV === "production" ? "" : LOCAL_ORIGIN)
  );
}

export function absoluteUrl(path: string): string {
  const origin = getSiteUrl();
  // When running outside Vercel, set NEXT_PUBLIC_APP_URL in production.
  // Without it, keep paths relative rather than emitting localhost as canonical.
  if (!origin) return path.startsWith("/") ? path : `/${path}`;

  return new URL(path.startsWith("/") ? path : `/${path}`, origin).toString();
}
