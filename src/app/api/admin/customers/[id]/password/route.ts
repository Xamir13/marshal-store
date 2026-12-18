import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { destroyAllUserSessions } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

const resetSchema = z.object({
  password: z
    .string()
    .min(8, "رمز عبور باید حداقل ۸ نویسه باشد")
    .max(128, "رمز عبور بیش از حد طولانی است")
    .regex(/[A-Za-z]/, "رمز عبور باید شامل حداقل یک حرف انگلیسی باشد")
    .regex(/\d/, "رمز عبور باید شامل حداقل یک عدد باشد"),
});

/**
 * POST: set a one-time temporary password for a customer.
 * Plaintext passwords are never returned or stored; all sessions are revoked
 * and the customer is required to choose a new password at the next login.
 */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "رمز عبور نامعتبر است", 422);
  }

  const customer = await db.user.findUnique({
    where: { id },
    select: { id: true, role: true, firstName: true, lastName: true },
  });
  if (!customer || customer.role !== "CUSTOMER") {
    return fail("مشتری یافت نشد", 404);
  }

  await db.user.update({
    where: { id: customer.id },
    data: {
      passwordHash: hashPassword(parsed.data.password),
      mustChangePassword: true,
    },
  });

  await destroyAllUserSessions(customer.id);
  await logAudit(admin.id, "reset_customer_password", "user", customer.id, {
    firstName: customer.firstName,
    lastName: customer.lastName,
    forcedChange: true,
  });

  return ok({ id: customer.id, passwordReset: true, mustChangePassword: true });
}
