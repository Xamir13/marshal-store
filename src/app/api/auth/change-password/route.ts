import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSessionForUser, destroyAllUserSessions, getCurrentUser } from "@/lib/session";
import { changePasswordSchema } from "@/lib/validations";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  const rl = rateLimit(
    `chpass:${user.id}`,
    RATE_LIMITS.changePassword.limit,
    RATE_LIMITS.changePassword.windowMs
  );
  if (!rl.ok) return fail(`درخواست‌های مکرر؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);

  const record = await db.user.findUnique({ where: { id: user.id } });
  if (!record || !verifyPassword(parsed.data.currentPassword, record.passwordHash)) {
    return fail("رمز عبور فعلی اشتباه است", 400, {
      fields: { currentPassword: "رمز عبور فعلی اشتباه است" },
    });
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashPassword(parsed.data.newPassword),
      mustChangePassword: false,
    },
  });

  // Revoke every existing session, then re-issue a fresh one for this device.
  await destroyAllUserSessions(user.id);
  await createSessionForUser(user.id);

  return ok({ success: true });
}
