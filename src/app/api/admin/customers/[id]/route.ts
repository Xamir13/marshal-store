import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { destroyAllUserSessions } from "@/lib/session";

type Ctx = { params: Promise<{ id: string }> };

/** GET: one customer's detail + their requests. */
export async function GET(_req: NextRequest, ctx: Ctx) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const customer = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isDisabled: true,
      createdAt: true,
      updatedAt: true,
      inquiries: {
        select: { id: true, code: true, status: true, createdAt: true, customerName: true, phone: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      contactRequests: {
        select: { id: true, code: true, subject: true, status: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      _count: { select: { favorites: true, inquiries: true, contactRequests: true } },
    },
  });
  if (!customer) return fail("مشتری یافت نشد", 404);
  return ok(customer);
}

/** PATCH: enable/disable a customer account. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  let body: { isDisabled?: boolean };
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  if (typeof body.isDisabled !== "boolean") {
    return fail("مقدار وضعیت حساب نامعتبر است", 400);
  }

  const customer = await db.user.findUnique({ where: { id } });
  if (!customer || customer.role !== "CUSTOMER") return fail("مشتری یافت نشد", 404);

  const updated = await db.user.update({
    where: { id },
    data: { isDisabled: body.isDisabled },
    select: { id: true, isDisabled: true, firstName: true, lastName: true, phone: true },
  });

  // Disabling an account revokes all its sessions immediately.
  if (body.isDisabled) await destroyAllUserSessions(id);

  await logAudit(admin.id, body.isDisabled ? "disable_customer" : "enable_customer", "user", id);
  return ok(updated);
}
