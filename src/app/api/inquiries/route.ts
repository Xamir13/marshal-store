import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";
import { inquiryCreateSchema } from "@/lib/validations";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { generateRequestCode } from "@/lib/password";
import { notifyAdmins } from "@/lib/push";
import { logAudit } from "@/lib/auth";

/** GET: the current customer's purchase inquiries (My Requests). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  const inquiries = await db.purchaseInquiry.findMany({
    where: { userId: user.id },
    include: { items: { orderBy: { id: "asc" } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return ok({ inquiries });
}

/**
 * POST: submit a purchase/price-inquiry request built from the user's cart.
 * The store has no online prices, so the cart turns into a quote request.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("برای ثبت درخواست خرید ابتدا وارد حساب شوید", 401);

  const rl = rateLimit(`inquiry:${user.id}`, RATE_LIMITS.inquiry.limit, RATE_LIMITS.inquiry.windowMs);
  if (!rl.ok) return fail(`درخواست‌های مکرر؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);

  let body: { note?: string; phone?: string; shippingAddressExtra?: string; deliveryDate?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = inquiryCreateSchema.safeParse(body);
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);
  const requestedDate = new Date(`${parsed.data.deliveryDate}T00:00:00.000Z`);
  if (
    Number.isNaN(requestedDate.getTime()) ||
    requestedDate.toISOString().slice(0, 10) !== parsed.data.deliveryDate
  ) {
    return fail("تاریخ ارسال معتبر نیست", 422);
  }

  const cart = await db.cart.findUnique({
    where: { userId: user.id },
    include: {
      items: {
        include: { product: { select: { id: true, title: true, isActive: true } } },
      },
    },
  });
  if (!cart || cart.items.length === 0) {
    return fail("سبد خرید شما خالی است", 400);
  }

  const inquiry = await db.purchaseInquiry.create({
    data: {
      code: generateRequestCode("INQ"),
      userId: user.id,
      customerName: `${user.firstName} ${user.lastName}`,
      phone: parsed.data.phone?.trim() || user.phone,
      note: parsed.data.note?.trim() || null,
      shippingProvince: "اصفهان",
      shippingCity: "اصفهان",
      shippingAddressExtra: parsed.data.shippingAddressExtra,
      deliveryDate: new Date(`${parsed.data.deliveryDate}T00:00:00.000Z`),
      status: "NEW",
      items: {
        create: cart.items
          .filter((item) => item.product && item.product.isActive)
          .map((item) => ({
            productId: item.productId,
            productTitle: item.product.title,
            quantity: item.quantity,
          })),
      },
    },
    include: { items: true },
  });

  await logAudit(user.id, "PURCHASE_REQUEST_SUBMITTED", "PurchaseInquiry", inquiry.id, {
    result: "SUCCESS",
    actorRole: user.role,
    actorName: user.firstName + " " + user.lastName,
    code: inquiry.code,
    itemCount: inquiry.items.length,
  });

  // The cart has been converted into a request → clear it.
  await db.cartItem.deleteMany({ where: { cartId: cart.id } });

  await notifyAdmins({
    title: "درخواست خرید جدید",
    body: `${inquiry.customerName} یک درخواست خرید جدید ثبت کرد.`,
    url: "/admin/purchase-inquiries",
  }).catch((error) => console.error("BLUE_HOME_ADMIN_PUSH_ERROR", error));

  return ok({ code: inquiry.code, id: inquiry.id }, 201);
}
