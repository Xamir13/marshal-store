import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createSessionForUser } from "@/lib/session";
import { loginSchema } from "@/lib/validations";
import { assertSameOrigin, fail, firstIssueMessage, getClientIp, ok, fieldErrors } from "@/lib/api";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return fail(firstIssueMessage(parsed.error), 422, { fields: fieldErrors(parsed.error) });
  }
  const { phone, password } = parsed.data;

  // Brute-force protection: per-IP and per-phone attempt limits.
  const ip = getClientIp(req);
  const byIp = rateLimit(`login:ip:${ip}`, RATE_LIMITS.login.limit * 3, RATE_LIMITS.login.windowMs);
  const byPhone = rateLimit(`login:phone:${phone}`, RATE_LIMITS.login.limit, RATE_LIMITS.login.windowMs);
  if (!byIp.ok || !byPhone.ok) {
    const wait = Math.max(byIp.retryAfterSec, byPhone.retryAfterSec);
    return fail(`تلاش‌های ناموفق زیاد بوده است. لطفاً ${wait} ثانیه دیگر تلاش کنید`, 429);
  }

  const user = await db.user.findUnique({ where: { phone } });
  const valid = user && !user.isDisabled && verifyPassword(password, user.passwordHash);
  if (!valid) {
    // Generic message: never reveal whether the phone number has an account.
    return fail("شماره موبایل یا رمز عبور اشتباه است", 401);
  }

  await createSessionForUser(user.id);

  return ok({
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
  });
}
