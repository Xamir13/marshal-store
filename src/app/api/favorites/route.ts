import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { logAudit } from "@/lib/auth";

/** GET: current user's favorite product ids. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return ok({ productIds: [] });
  const rows = await db.favorite.findMany({
    where: { userId: user.id },
    select: { productId: true },
  });
  return ok({ productIds: rows.map((r) => r.productId) });
}

/** POST: toggle favorite for a product. */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("برای ذخیره علاقه‌مندی‌ها ابتدا وارد حساب شوید", 401);

  let body: { productId?: string };
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const productId = body.productId?.trim();
  if (!productId) return fail("شناسه محصول نامعتبر است", 400);

  const product = await db.product.findUnique({
    where: { id: productId },
    select: { id: true, title: true, isActive: true },
  });
  if (!product || !product.isActive) return fail("محصول یافت نشد", 404);

  const existing = await db.favorite.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
  });

  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
    await logAudit(user.id, "FAVORITE_REMOVED", "Favorite", existing.id, {
      result: "SUCCESS", actorRole: user.role, actorName: user.firstName + " " + user.lastName,
      productTitle: product.title,
    });
    return ok({ favorited: false, productId });
  }

  const favorite = await db.favorite.create({ data: { userId: user.id, productId } });
  await logAudit(user.id, "FAVORITE_ADDED", "Favorite", favorite.id, {
    result: "SUCCESS", actorRole: user.role, actorName: user.firstName + " " + user.lastName,
    productTitle: product.title,
  });
  return ok({ favorited: true, productId });
}
