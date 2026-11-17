import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { parseSpecs, parseFeatures } from "@/lib/products";
import { ok, fail } from "@/lib/api";

export const dynamic = "force-dynamic";

const PRODUCT_INCLUDE = {
  brand: { select: { title: true } },
  category: { select: { slug: true, title: true } },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof PRODUCT_INCLUDE }>;

/**
 * Probe the runtime client DMMF once. A long-running dev server can hold a
 * generated Prisma client that predates the latest schema.prisma (hot reload
 * never reloads node_modules), so `model` may not be selectable yet. The
 * route degrades gracefully instead of throwing PrismaClientValidationError.
 */
const HAS_MODEL_COLUMN: boolean = (() => {
  try {
    const product = Prisma.dmmf.datamodel.models.find((m) => m.name === "Product");
    return product?.fields.some((f) => f.name === "model") ?? false;
  } catch {
    return false;
  }
})();

/**
 * Serialize a product for public comparison payloads.
 * Internal ids are never exposed — slugs are the stable public identifier.
 * Prices do not exist in this store (phone inquiry only), so none are returned.
 */
function serializeProduct(product: ProductWithRelations) {
  return {
    slug: product.slug,
    title: product.title,
    model: product.model ?? null,
    brandTitle: product.brand?.title ?? null,
    specs: parseSpecs(product.specs),
    features: parseFeatures(product.features),
    availability: product.availability,
    mainImage: product.mainImage,
  };
}

/**
 * GET /api/products/compare
 *
 * Mode 1 — candidate picker:
 *   ?category={categorySlug}&exclude={productSlug}
 *   Lists other ACTIVE products of the same (active) category so Product A
 *   can pick a Product B from the modal.
 *
 * Mode 2 — pair comparison:
 *   ?a={slugA}&b={slugB}
 *   Validates both products are active and belong to the SAME category,
 *   then returns both with parsed specs/features for the comparison table.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const slugA = sp.get("a")?.trim() ?? "";
  const slugB = sp.get("b")?.trim() ?? "";
  const categorySlug = sp.get("category")?.trim() ?? "";
  const excludeSlug = sp.get("exclude")?.trim() ?? "";

  // ----- Mode 1: candidate list for the picker modal -----
  if (!slugA && !slugB) {
    if (!categorySlug) {
      return fail("دسته‌بندی محصول برای انتخاب محصول دوم مشخص نیست", 400);
    }

    const candidateSelect: Prisma.ProductSelect = {
      slug: true,
      title: true,
      mainImage: true,
      availability: true,
      brand: { select: { title: true } },
    };
    if (HAS_MODEL_COLUMN) candidateSelect.model = true;

    const products = await db.product.findMany({
      where: {
        isActive: true,
        ...(excludeSlug ? { slug: { not: excludeSlug } } : {}),
        category: { is: { slug: categorySlug, isActive: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: candidateSelect,
      take: 60,
    });

    return ok({
      items: products.map((p) => ({
        slug: p.slug,
        title: p.title,
        model: p.model ?? null,
        brandTitle: p.brand?.title ?? null,
        mainImage: p.mainImage,
        availability: p.availability,
      })),
    });
  }

  // ----- Mode 2: pair comparison -----
  if (!slugA || !slugB) {
    return fail("برای مقایسه، شناسه (slug) هر دو محصول لازم است", 400);
  }
  if (slugA === slugB) {
    return fail("یک محصول را نمی‌توان با خودش مقایسه کرد", 400);
  }

  const [a, b] = await Promise.all([
    db.product.findUnique({ where: { slug: slugA }, include: PRODUCT_INCLUDE }),
    db.product.findUnique({ where: { slug: slugB }, include: PRODUCT_INCLUDE }),
  ]);

  if (!a || !a.isActive) return fail("محصول اول یافت نشد", 404);
  if (!b || !b.isActive) return fail("محصول دوم یافت نشد", 404);
  if (!a.categoryId || a.categoryId !== b.categoryId) {
    return fail("مقایسه بین دسته‌بندی‌های مختلف مجاز نیست", 400);
  }

  return ok({
    category: a.category ? { slug: a.category.slug, title: a.category.title } : null,
    a: serializeProduct(a),
    b: serializeProduct(b),
  });
}
