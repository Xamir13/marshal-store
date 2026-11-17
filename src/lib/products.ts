import "server-only";
import { db } from "@/lib/db";
import { PAGE_SIZE, type ProductCardData } from "@/lib/types";
import type { Prisma } from "@prisma/client";

export type ProductFlag =
  | "featured"
  | "best-seller"
  | "daily-deal"
  | "special-offer"
  | "new-arrival"
  | "popular"
  | "discount";

const FLAG_WHERE: Record<ProductFlag, Prisma.ProductWhereInput> = {
  featured: { isFeatured: true },
  "best-seller": { isBestSeller: true },
  "daily-deal": { isDailyDeal: true },
  "special-offer": { isSpecialOffer: true },
  "new-arrival": { isNewArrival: true },
  popular: { isPopular: true },
  discount: { discountLabel: { not: null } },
};

const productInclude = {
  brand: { select: { title: true, slug: true } },
  category: { select: { title: true, slug: true } },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: typeof productInclude;
}>;

export function toCardData(product: ProductWithRelations): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    shortDescription: product.shortDescription,
    mainImage: product.mainImage,
    availability: product.availability,
    discountLabel: product.discountLabel,
    brandTitle: product.brand?.title ?? null,
    brandSlug: product.brand?.slug ?? null,
    categoryTitle: product.category?.title ?? null,
    categorySlug: product.category?.slug ?? null,
    flags: {
      isFeatured: product.isFeatured,
      isBestSeller: product.isBestSeller,
      isDailyDeal: product.isDailyDeal,
      isSpecialOffer: product.isSpecialOffer,
      isNewArrival: product.isNewArrival,
      isPopular: product.isPopular,
    },
  };
}

export interface QueryProductsOptions {
  q?: string;
  categorySlug?: string;
  brandSlug?: string;
  flag?: ProductFlag | null;
  sort?: "newest" | "oldest" | "title" | "popular";
  page?: number;
  pageSize?: number;
  onlyActive?: boolean;
}

export interface QueryProductsResult {
  items: ProductCardData[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/** Central catalog query used by listing pages and the public products API. */
export async function queryProducts(
  options: QueryProductsOptions = {}
): Promise<QueryProductsResult> {
  const {
    q,
    categorySlug,
    brandSlug,
    flag,
    sort = "newest",
    page = 1,
    pageSize = PAGE_SIZE,
    onlyActive = true,
  } = options;

  const where: Prisma.ProductWhereInput = {};
  if (onlyActive) where.isActive = true;
  if (flag && FLAG_WHERE[flag]) where.AND = [FLAG_WHERE[flag]];
  if (categorySlug) where.category = { slug: categorySlug, isActive: true };
  if (brandSlug) where.brand = { slug: brandSlug, isActive: true };
  if (q && q.trim()) {
    const term = q.trim();
    where.OR = [
      { title: { contains: term } },
      { shortDescription: { contains: term } },
      { description: { contains: term } },
      { brand: { is: { title: { contains: term } } } },
      { category: { is: { title: { contains: term } } } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [{ createdAt: "desc" }];
  if (sort === "oldest") orderBy[0] = { createdAt: "asc" };
  else if (sort === "title") orderBy[0] = { title: "asc" };
  else if (sort === "popular")
    orderBy.unshift({ isPopular: "desc" });

  const safePageSize = Math.min(Math.max(pageSize, 1), 48);
  const safePage = Math.max(page, 1);

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      include: productInclude,
      orderBy,
      skip: (safePage - 1) * safePageSize,
      take: safePageSize,
    }),
  ]);

  return {
    items: products.map(toCardData),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages: Math.max(1, Math.ceil(total / safePageSize)),
  };
}

export function parseSpecs(specs: string | null) {
  if (!specs) return [];
  try {
    const parsed = JSON.parse(specs);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (row): row is { key: string; value: string } =>
          row && typeof row.key === "string" && typeof row.value === "string"
      )
      .map((row) => ({ key: row.key, value: row.value }));
  } catch {
    return [];
  }
}

export function parseFeatures(features: string | null): string[] {
  if (!features) return [];
  try {
    const parsed = JSON.parse(features);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((f): f is string => typeof f === "string" && f.trim().length > 0);
  } catch {
    return [];
  }
}
