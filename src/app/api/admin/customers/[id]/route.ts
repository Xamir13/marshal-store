
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { destroyAllUserSessions } from "@/lib/session";

type Ctx = {
  params: Promise<{ id: string }>;
};

/** GET: one customer's detail + their requests. */
export async function GET(_req: NextRequest, ctx: Ctx) {
  const admin = await requireApiAdmin();

  if (!admin) {
    return fail("دسترسی غیرمجاز", 403);
  }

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
        select: {
          id: true,
          code: true,
          status: true,
          createdAt: true,
          customerName: true,
          phone: true,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      contactRequests: {
        select: {
          id: true,
          code: true,
          subject: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      _count: {
        select: {
          favorites: true,
          inquiries: true,
          contactRequests: true,
        },
      },
    },
  });

  if (!customer) {
    return fail("مشتری یافت نشد", 404);
  }

  return ok(customer);
}

/** PATCH: enable/disable a customer account. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) {
    return fail("درخواست نامعتبر است", 403);
  }

  const admin = await requireApiAdmin();

  if (!admin) {
    return fail("دسترسی غیرمجاز", 403);
  }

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

  const customer = await db.user.findUnique({
    where: { id },
  });

  if (!customer || customer.role !== "CUSTOMER") {
    return fail("مشتری یافت نشد", 404);
  }

  const updated = await db.user.update({
    where: { id },
    data: { isDisabled: body.isDisabled },
    select: {
      id: true,
      isDisabled: true,
      firstName: true,
      lastName: true,
      phone: true,
    },
  });

  // Disabling an account revokes all its sessions immediately.
  if (body.isDisabled) {
    await destroyAllUserSessions(id);
  }

  await logAudit(
    admin.id,
    body.isDisabled ? "disable_customer" : "enable_customer",
    "user",
    id
  );

  return ok(updated);
}

/**
 * DELETE: permanently delete a customer while preserving detached request
 * history.
 *
 * Only CUSTOMER accounts can be deleted through this endpoint.
 * Administrator accounts are protected.
 */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) {
    return fail("درخواست نامعتبر است", 403);
  }

  const admin = await requireApiAdmin();

  if (!admin) {
    return fail("دسترسی غیرمجاز", 403);
  }

  const { id } = await ctx.params;

  const customer = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      role: true,
    },
  });

  // Never delete an administrator account through this endpoint.
  if (!customer || customer.role !== "CUSTOMER") {
    return fail("مشتری یافت نشد", 404);
  }

  await db.$transaction(async (tx) => {
    // Keep an audit record under the administrator performing the deletion.
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "delete_customer",
        entity: "user",
        entityId: customer.id,
        details: JSON.stringify({
          firstName: customer.firstName,
          lastName: customer.lastName,
        }),
      },
    });

    /*
     * Based on the current Prisma schema:
     *
     * Cascade deletion:
     * - Sessions
     * - Favorites
     * - Cart and cart items
     * - Support conversation and messages
     *
     * Preserved and detached from the deleted account:
     * - Purchase inquiries
     * - Contact requests
     * - Request notes authored by the customer
     * - Existing audit logs of the deleted customer
     */
    await tx.user.delete({
      where: { id: customer.id },
    });
  });

  return ok({
    id: customer.id,
    deleted: true,
  });
}
