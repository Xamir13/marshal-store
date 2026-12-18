import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { logAudit } from "@/lib/auth";

const cartInclude = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          title: true,
          mainImage: true,
          availability: true,
          isActive: true,
          brand: { select: { title: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" as const },
  },
};

async function getOrCreateCart(userId: string) {
  return db.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

function serializeCart(cart: {
  id: string;
  items: {
    id: string;
    quantity: number;
    product: {
      id: string;
      slug: string;
      title: string;
      mainImage: string | null;
      availability: string;
      isActive: boolean;
      brand: { title: string } | null;
    };
  }[];
}) {
  return {
    id: cart.id,
    items: cart.items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      product: {
        id: item.product.id,
        slug: item.product.slug,
        title: item.product.title,
        mainImage: item.product.mainImage,
        availability: item.product.availability,
        isOrderable: item.product.isActive && item.product.availability !== "OUT_OF_STOCK",
        brandTitle: item.product.brand?.title ?? null,
      },
    })),
    count: cart.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

/** GET: the current user's cart. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return ok({ id: null, items: [], count: 0 });
  const cart = await db.cart.findUnique({
    where: { userId: user.id },
    include: cartInclude,
  });
  if (!cart) return ok({ id: null, items: [], count: 0 });
  return ok(serializeCart(cart));
}

/** POST: add a product (or increase its quantity). */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("برای افزودن به سبد خرید ابتدا وارد حساب شوید", 401);

  let body: { productId?: string; quantity?: number };
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const productId = body.productId?.trim();
  const quantity = Math.min(Math.max(parseInt(String(body.quantity ?? 1), 10) || 1, 1), 99);
  if (!productId) return fail("شناسه محصول نامعتبر است", 400);

  const product = await db.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) return fail("محصول یافت نشد", 404);
  if (product.availability === "OUT_OF_STOCK") {
    return fail("این محصول در حال حاضر ناموجود است", 409);
  }

  const cart = await getOrCreateCart(user.id);
  const existing = await db.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });

  let auditItemId = existing?.id;
  if (existing) {
    await db.cartItem.update({
      where: { id: existing.id },
      data: { quantity: Math.min(existing.quantity + quantity, 99) },
    });
  } else {
    const createdItem = await db.cartItem.create({
      data: { cartId: cart.id, productId, quantity },
    });
    auditItemId = createdItem.id;
  }

  await logAudit(user.id, existing ? "CART_ITEM_QUANTITY_CHANGED" : "CART_ITEM_ADDED", "CartItem", auditItemId, {
    result: "SUCCESS",
    actorRole: user.role,
    actorName: user.firstName + " " + user.lastName,
    productTitle: product.title,
    quantity: existing ? Math.min(existing.quantity + quantity, 99) : quantity,
  });

  const fresh = await db.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
  return ok(serializeCart(fresh!));
}

/** PATCH: set an item quantity (0 removes it). */
export async function PATCH(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  let body: { itemId?: string; quantity?: number };
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const itemId = body.itemId?.trim();
  const quantity = parseInt(String(body.quantity), 10);
  if (!itemId || Number.isNaN(quantity)) return fail("اطلاعات ارسالی معتبر نیست", 400);

  const item = await db.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true, product: { select: { title: true } } },
  });
  if (!item || item.cart.userId !== user.id) return fail("آیتم سبد یافت نشد", 404);

  if (quantity <= 0) {
    await db.cartItem.delete({ where: { id: itemId } });
    await logAudit(user.id, "CART_ITEM_REMOVED", "CartItem", itemId, {
      result: "SUCCESS", actorRole: user.role, actorName: user.firstName + " " + user.lastName,
      productTitle: item.product.title,
    });
  } else {
    const nextQuantity = Math.min(quantity, 99);
    await db.cartItem.update({ where: { id: itemId }, data: { quantity: nextQuantity } });
    await logAudit(user.id, "CART_ITEM_QUANTITY_CHANGED", "CartItem", itemId, {
      result: "SUCCESS", actorRole: user.role, actorName: user.firstName + " " + user.lastName,
      productTitle: item.product.title, quantity: nextQuantity,
    });
  }

  const fresh = await db.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
  return ok(serializeCart(fresh!));
}

/** DELETE: remove an item (?itemId= or JSON body). */
export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  let itemId = req.nextUrl.searchParams.get("itemId");
  if (!itemId) {
    try {
      const body = (await req.json()) as { itemId?: string };
      itemId = body.itemId?.trim() || null;
    } catch {
      itemId = null;
    }
  }
  if (!itemId) return fail("شناسه آیتم نامعتبر است", 400);

  const item = await db.cartItem.findUnique({
    where: { id: itemId },
    include: { cart: true, product: { select: { title: true } } },
  });
  if (!item || item.cart.userId !== user.id) return fail("آیتم سبد یافت نشد", 404);

  await db.cartItem.delete({ where: { id: itemId } });
  await logAudit(user.id, "CART_ITEM_REMOVED", "CartItem", itemId, {
    result: "SUCCESS", actorRole: user.role, actorName: user.firstName + " " + user.lastName,
    productTitle: item.product.title,
  });
  const fresh = await db.cart.findUnique({ where: { userId: user.id }, include: cartInclude });
  return ok(serializeCart(fresh!));
}
