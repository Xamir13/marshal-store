import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok } from "@/lib/api";

/** Live search suggestions for the header search box. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return ok({ products: [], categories: [], brands: [] });

  const [products, categories, brands] = await Promise.all([
    db.product.findMany({
      where: {
        isActive: true,
        OR: [
          { title: { contains: q } },
          { shortDescription: { contains: q } },
          { brand: { is: { title: { contains: q } } } },
          { category: { is: { title: { contains: q } } } },
        ],
      },
      include: {
        brand: { select: { title: true } },
        category: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    db.category.findMany({
      where: { isActive: true, title: { contains: q } },
      orderBy: { sortOrder: "asc" },
      take: 4,
    }),
    db.brand.findMany({
      where: { isActive: true, title: { contains: q } },
      orderBy: { sortOrder: "asc" },
      take: 4,
    }),
  ]);

  return ok({
    products: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      mainImage: p.mainImage,
      brandTitle: p.brand?.title ?? null,
      categoryTitle: p.category?.title ?? null,
    })),
    categories: categories.map((c) => ({ id: c.id, slug: c.slug, title: c.title })),
    brands: brands.map((b) => ({ id: b.id, slug: b.slug, title: b.title })),
  });
}
