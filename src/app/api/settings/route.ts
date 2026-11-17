import { ok } from "@/lib/api";
import { getSiteSettings, getSocialLinks } from "@/lib/settings";

/** Public site settings for client components (footer/contact fallbacks). */
export async function GET() {
  const [settings, social] = await Promise.all([
    getSiteSettings(),
    getSocialLinks(true),
  ]);
  return ok({ settings, social });
}
