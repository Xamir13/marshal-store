import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

const SITE_URL = getSiteUrl();

function toSitemapImageUrl(image?: string | null): string | undefined {
  if (!image || !SITE_URL) return undefined;
  try {
    return new URL(image, SITE_URL).toString();
  } catch {
    return undefined;
  }
}

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/products", priority: 0.9 },
  { path: "/categories", priority: 0.85 },
  { path: "/brands", priority: 0.75 },
  { path: "/offers", priority: 0.75 },
  { path: "/best-sellers", priority: 0.7 },
  { path: "/new-arrivals", priority: 0.7 },
  { path: "/daily-deals", priority: 0.7 },
  { path: "/buying-guide", priority: 0.85 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Never publish localhost or a preview URL as the production sitemap origin.
  if (!SITE_URL) return [];

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority,
  }));

  try {
    const [products, categories, brands, guides] = await Promise.all([
      db.product.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true, mainImage: true },
      }),
      db.category.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true, image: true },
      }),
      db.brand.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true, logo: true },
      }),
      db.buyingGuide.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
      }),
    ]);

    products.forEach((product) => {
      entries.push({
        url: `${SITE_URL}/products/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly",
        priority: 0.65,
        ...(toSitemapImageUrl(product.mainImage) ? { images: [toSitemapImageUrl(product.mainImage)!] } : {}),
      });
    });

    categories.forEach((category) => {
      entries.push({
        url: `${SITE_URL}/categories/${category.slug}`,
        lastModified: category.updatedAt,
        changeFrequency: "weekly",
        priority: 0.65,
        ...(toSitemapImageUrl(category.image) ? { images: [toSitemapImageUrl(category.image)!] } : {}),
      });
    });

    brands.forEach((brand) => {
      entries.push({
        url: `${SITE_URL}/brands/${brand.slug}`,
        lastModified: brand.updatedAt,
        changeFrequency: "weekly",
        priority: 0.55,
        ...(toSitemapImageUrl(brand.logo) ? { images: [toSitemapImageUrl(brand.logo)!] } : {}),
      });
    });

    guides.forEach((guide) => {
      entries.push({
        url: `${SITE_URL}/buying-guide/${guide.slug}`,
        lastModified: guide.updatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    });
  } catch {
    // Keep the public static routes available if the database is temporarily down.
  }

  return entries;
}
