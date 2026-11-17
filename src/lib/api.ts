import { NextResponse } from "next/server";

/** Success JSON response. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data as object, { status });
}

/** Persian error response. */
export function fail(error: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error, ...extra }, { status });
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Basic CSRF defense for cookie-authenticated mutations.
 *
 * The app is frequently reached through a reverse proxy / preview gateway
 * where the public host the browser sees differs from the internal `Host`
 * header that Next.js receives. A naive Origin === Host comparison rejects
 * every legitimate same-site request in that setup (observed as 403
 * "درخواست نامعتبر است" on register/login).
 *
 * Strategy (defense in depth, SameSite=Lax cookies remain enabled):
 * 1. Browsers attest how a request was initiated via `Sec-Fetch-Site`
 *    (a forbidden header name — JavaScript cannot forge it). `same-origin`,
 *    `same-site` and `none` are trustworthy same-site signals regardless of
 *    proxy rewrites, so they are accepted.
 * 2. Otherwise the Origin host is compared against every host this
 *    deployment is legitimately reachable through: the internal Host header,
 *    X-Forwarded-Host, and explicitly configured origins (ALLOWED_ORIGINS
 *    env var, comma-separated URLs).
 * Cross-site browser requests (Sec-Fetch-Site: cross-site) whose origin does
 * not match any known host are rejected — that is exactly the CSRF case.
 */
export function assertSameOrigin(req: Request): boolean {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (
    secFetchSite &&
    ["same-origin", "same-site", "none"].includes(secFetchSite.toLowerCase())
  ) {
    return true;
  }

  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser client or same-origin GET navigation

  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }

  const candidates = new Set<string>();
  const host = req.headers.get("host");
  if (host) candidates.add(host.toLowerCase());

  const forwardedHost = req.headers.get("x-forwarded-host");
  if (forwardedHost) {
    for (const part of forwardedHost.split(",")) {
      const candidate = part.trim().toLowerCase();
      if (candidate) candidates.add(candidate);
    }
  }

  const configured = process.env.ALLOWED_ORIGINS;
  if (configured) {
    for (const entry of configured.split(",")) {
      const candidate = entry.trim();
      if (!candidate) continue;
      try {
        candidates.add(new URL(candidate).host.toLowerCase());
      } catch {
        // ignore malformed entries
      }
    }
  }

  return candidates.has(originHost);
}

/** Extract the first Persian-friendly validation message from a Zod error. */
export function firstIssueMessage(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "اطلاعات ارسالی معتبر نیست";
}

export function fieldErrors(error: {
  issues: { message: string; path: (string | number | symbol)[] }[];
}): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !result[key]) result[key] = issue.message;
  }
  return result;
}
