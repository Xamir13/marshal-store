import "server-only";
import { db } from "@/lib/db";
import type { SiteSettingsData, SocialLinkData, QuickLink } from "@/lib/types";

const DEFAULT_QUICK_LINKS: QuickLink[] = [
  { title: "پیشنهادهای شگفت‌انگیز", href: "/daily-deals", icon: "zap" },
  { title: "پرفروش‌ترین‌ها", href: "/best-sellers", icon: "trending-up" },
  { title: "پیشنهادهای ویژه", href: "/offers", icon: "badge-percent" },
  { title: "جدیدترین محصولات", href: "/new-arrivals", icon: "sparkles" },
  { title: "تخفیف‌دارها", href: "/products?flag=discount", icon: "percent" },
  { title: "محبوب‌ترین‌ها", href: "/products?flag=popular", icon: "heart" },
];

export function rebrandStoreText(value: string | null): string | null {
  if (value === null) return null;
  return value
    .replace(/مارشال(?:\s*استور)?/gi, "بلو هوم")
    .replace(/\bMARSHALL?(?:\s+STORE)?\b/gi, "BLUE HOME")
    .replace(/marshall-store/gi, "blue-home");
}
async function ensureSettingsRow() {
  return db.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1 },
  });
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  const row = await ensureSettingsRow();
  let quickLinks = DEFAULT_QUICK_LINKS;
  if (row.quickLinks) {
    try {
      const parsed = JSON.parse(row.quickLinks);
      if (Array.isArray(parsed) && parsed.length > 0) {
        quickLinks = parsed.map((link) => ({
          ...link,
          title: rebrandStoreText(typeof link?.title === "string" ? link.title : null) ?? String(link?.title ?? ""),
        })) as QuickLink[];
      }
    } catch {
      // fall back to defaults
    }
  }
  return {
    aboutUs: rebrandStoreText(row.aboutUs),
    contactPhone: row.contactPhone,
    address: rebrandStoreText(row.address),
    email: rebrandStoreText(row.email),
    footerText: rebrandStoreText(row.footerText),
    quickLinks,
  };
}

export async function getQuickLinks(): Promise<QuickLink[]> {
  return (await getSiteSettings()).quickLinks;
}

export async function getSocialLinks(onlyActive = true): Promise<SocialLinkData[]> {
  const links = await db.socialLink.findMany({
    where: onlyActive ? { isActive: true } : {},
    orderBy: { sortOrder: "asc" },
  });
  return links.map((l) => ({
    id: l.id,
    platform: rebrandStoreText(l.platform) ?? l.platform,
    url: l.url,
    icon: l.icon,
    sortOrder: l.sortOrder,
    isActive: l.isActive,
  }));
}
