import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/products", priority: 0.7 },
  { path: "/categories", priority: 0.7 },
  { path: "/brands", priority: 0.7 },
  { path: "/offers", priority: 0.7 },
  { path: "/best-sellers", priority: 0.7 },
  { path: "/new-arrivals", priority: 0.7 },
  { path: "/daily-deals", priority: 0.7 },
  { path: "/buying-guide", priority: 0.7 },
  { path: "/about", priority: 0.7 },
  { path: "/contact", priority: 0.7 },
  { path: "/login", priority: 0.7 },
  { path: "/register", priority: 0.7 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map(({ path, priority }) => ({
    url: `${BASE_URL}${path}`,
    lastModified,
    changeFrequency: "weekly",
    priority,
  }));

  try {
    const [products, categories, brands, guides] = await Promise.all([
      db.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      db.brand.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
      db.buyingGuide.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    ]);

    products.forEach((product) => {
      entries.push({
        url: `${BASE_URL}/products/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    });

    categories.forEach((category) => {
      entries.push({
        url: `${BASE_URL}/categories/${category.slug}`,
        lastModified: category.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    });

    brands.forEach((brand) => {
      entries.push({
        url: `${BASE_URL}/brands/${brand.slug}`,
        lastModified: brand.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    });

    guides.forEach((guide) => {
      entries.push({
        url: `${BASE_URL}/buying-guide/${guide.slug}`,
        lastModified: guide.updatedAt,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    });
  } catch {
    // Database unavailable: sitemap falls back to static routes only.
  }

  return entries;
}
