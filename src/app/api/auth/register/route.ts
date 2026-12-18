import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { createSessionForUser } from "@/lib/session";
import { registerSchema } from "@/lib/validations";
import { assertSameOrigin, fail, firstIssueMessage, getClientIp, ok, fieldErrors } from "@/lib/api";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { logAudit } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const rl = rateLimit(`register:${getClientIp(req)}`, RATE_LIMITS.register.limit, RATE_LIMITS.register.windowMs);
  if (!rl.ok) {
    return fail(`تعداد درخواست‌های ثبت‌نام زیاد است. لطفاً ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return fail(firstIssueMessage(parsed.error), 422, { fields: fieldErrors(parsed.error) });
  }
  const { firstName, lastName, phone, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { phone } });
  if (existing) {
    return fail("این شماره موبایل قبلاً در فروشگاه ثبت شده است", 409, {
      fields: { phone: "این شماره موبایل قبلاً ثبت شده است" },
    });
  }

  const user = await db.user.create({
    data: {
      firstName,
      lastName,
      phone,
      passwordHash: hashPassword(password),
      role: "CUSTOMER",
    },
  });

  await createSessionForUser(user.id);
  await logAudit(user.id, "CUSTOMER_REGISTERED", "User", user.id, {
    result: "SUCCESS",
    actorRole: "CUSTOMER",
    actorName: user.firstName + " " + user.lastName,
  });

  return ok(
    {
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
      },
    },
    201
  );
}
