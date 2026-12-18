import { NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { requireApiUser } from "@/lib/auth";
import { destroyCurrentSession } from "@/lib/session";
import { deleteAccountSchema } from "@/lib/validations";
import { assertSameOrigin, fail, firstIssueMessage, ok, fieldErrors } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/account/delete — customer self-service account deletion.
 *
 * Distinct from logout on purpose:
 *  - Logout only ends the session and keeps every account record.
 *  - Deactivation/anonymization happens here, after an explicit password
 *    verification, and it can never be triggered for another user (the
 *    authenticated session defines the target account).
 *
 * Data-retention rules (business records must survive the customer):
 *  - Removed: sessions, favorites, cart + items; the phone number is released,
 *    profile fields are anonymized, the password is invalidated, the account
 *    is disabled.
 *  - Kept (with an anonymized owner): purchase inquiries, contact requests,
 *    support conversations, audit logs — business records whose customer-facing
 *    copies already hold denormalized name/phone snapshots.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const user = await requireApiUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  // Administrators manage their accounts offline; the customer dashboard
  // must never be able to delete an admin account.
  if (user.role === "ADMIN") {
    return fail("حساب مدیر از طریق این بخش قابل حذف نیست", 403);
  }

  // Small guard against accidental double submits / abuse.
  const limit = rateLimit(`account-delete:${user.id}`, 3, 60 * 60 * 1000);
  if (!limit.ok) {
    return fail(
      `تلاش‌های ناموفق زیاد بوده است. لطفاً ${limit.retryAfterSec} ثانیه دیگر تلاش کنید`,
      429
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = deleteAccountSchema.safeParse(body);
  if (!parsed.success) {
    return fail(firstIssueMessage(parsed.error), 422, { fields: fieldErrors(parsed.error) });
  }

  const account = await db.user.findUnique({ where: { id: user.id } });
  if (!account || account.isDisabled) {
    return fail("حساب کاربری یافت نشد", 404);
  }
  if (!verifyPassword(parsed.data.password, account.passwordHash)) {
    return fail("رمز عبور واردشده صحیح نیست؛ حذف حساب انجام نشد", 401);
  }

  // Anonymize instead of hard-deleting so business records keep their
  // references and the store history stays intact. The released phone slot is
  // filled with an un-reusable placeholder that cannot collide with a real
  // mobile number (real phones always match /^09\d{9}$/).
  const deletedPhone = `deleted-${randomBytes(8).toString("hex")}`;
  await db.$transaction([
    // Personal preference data goes away entirely.
    db.favorite.deleteMany({ where: { userId: user.id } }),
    // Kill every session of this account (all devices).
    db.session.deleteMany({ where: { userId: user.id } }),
    // Anonymize + deactivate the account itself.
    db.user.update({
      where: { id: user.id },
      data: {
        firstName: "کاربر",
        lastName: "حذف‌شده",
        phone: deletedPhone,
        passwordHash: `deleted$${randomBytes(16).toString("hex")}$${randomBytes(32).toString("hex")}$${randomBytes(64).toString("hex")}`,
        isDisabled: true,
        mustChangePassword: false,
      },
    }),
  ]);

  // The cart references the user with cascade, but deleting it explicitly
  // first keeps intent obvious and avoids surprises on unusual data shapes.
  await db.cart.deleteMany({ where: { userId: user.id } }).catch(() => {});

  // Best-effort audit trail (kept even though the actor is anonymized).
  await db.auditLog
    .create({
      data: {
        userId: user.id,
        action: "ACCOUNT_SELF_DELETED",
        entity: "User",
        entityId: user.id,
        details: JSON.stringify({
          anonymizedPhone: deletedPhone,
          result: "SUCCESS",
          actorRole: "CUSTOMER",
          actorName: user.firstName + " " + user.lastName,
        }),
      },
    })
    .catch(() => {});

  // Clear the cookie of the current device as the final step.
  await destroyCurrentSession();

  return ok({ message: "حساب کاربری شما حذف شد" });
}
