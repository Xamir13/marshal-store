import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";
import { contactRequestSchema } from "@/lib/validations";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { generateRequestCode } from "@/lib/password";
import { notifyAdmins } from "@/lib/push";
import { logAudit } from "@/lib/auth";

/**
 * POST: public floating-button / contact-page form.
 * Guests can submit; when logged in the request is linked to the account.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const rl = rateLimit(
    `contact:${getClientKey(req)}`,
    RATE_LIMITS.contact.limit,
    RATE_LIMITS.contact.windowMs
  );
  if (!rl.ok) return fail(`درخواست‌های مکرر؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = contactRequestSchema.safeParse(body);
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);
  const data = parsed.data;

  let productTitle: string | null = null;
  if (data.productId) {
    const product = await db.product.findUnique({
      where: { id: data.productId },
      select: { id: true, title: true, isActive: true },
    });
    if (!product || !product.isActive) {
      return fail("محصول مرتبط یافت نشد؛ فیلد محصول را خالی بگذارید", 404);
    }
    productTitle = product.title;
  }

  const user = await getCurrentUser();

  const request = await db.contactRequest.create({
    data: {
      code: generateRequestCode("CT"),
      userId: user?.id ?? null,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      subject: data.subject,
      productId: productTitle ? data.productId ?? null : null,
      productTitle,
      message: data.message,
      contactMethod: data.contactMethod,
      status: "NEW",
    },
  });

  await logAudit(user?.id ?? null, "CONTACT_REQUEST_SUBMITTED", "ContactRequest", request.id, {
    result: "SUCCESS",
    actorRole: user?.role ?? "GUEST",
    actorName: user ? user.firstName + " " + user.lastName : request.firstName + " " + request.lastName,
    code: request.code,
    subject: request.subject,
    title: request.subject,
    productTitle,
  });

  await notifyAdmins({
    title: "درخواست تماس جدید",
    body: `${request.firstName} ${request.lastName}: ${request.subject}`,
    url: "/admin/contact-requests",
  }).catch((error) => console.error("BLUE_HOME_ADMIN_PUSH_ERROR", error));

  return ok({ code: request.code, id: request.id }, 201);
}

function getClientKey(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd ? fwd.split(",")[0].trim() : (req.headers.get("x-real-ip") ?? "unknown");
}
