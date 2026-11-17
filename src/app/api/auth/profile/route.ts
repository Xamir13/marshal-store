import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { getCurrentUser } from "@/lib/session";
import { profileUpdateSchema } from "@/lib/validations";
import { assertSameOrigin, fail, firstIssueMessage, ok, fieldErrors } from "@/lib/api";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  const rl = rateLimit(`profile:${user.id}`, RATE_LIMITS.profile.limit, RATE_LIMITS.profile.windowMs);
  if (!rl.ok) return fail(`درخواست‌های مکرر؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return fail(firstIssueMessage(parsed.error), 422, { fields: fieldErrors(parsed.error) });
  }
  const { firstName, lastName, phone, currentPassword } = parsed.data;

  const record = await db.user.findUnique({ where: { id: user.id } });
  if (!record || !verifyPassword(currentPassword, record.passwordHash)) {
    return fail("رمز عبور فعلی اشتباه است؛ ویرایش اطلاعات تأیید نشد", 400, {
      fields: { currentPassword: "رمز عبور فعلی اشتباه است" },
    });
  }

  // Phone changes require uniqueness + password verification (done above).
  if (phone !== record.phone) {
    const taken = await db.user.findUnique({ where: { phone } });
    if (taken) {
      return fail("این شماره موبایل قبلاً ثبت شده است", 409, {
        fields: { phone: "این شماره موبایل قبلاً ثبت شده است" },
      });
    }
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: { firstName, lastName, phone },
  });

  return ok({
    user: {
      id: updated.id,
      firstName: updated.firstName,
      lastName: updated.lastName,
      phone: updated.phone,
      role: updated.role,
    },
  });
}
