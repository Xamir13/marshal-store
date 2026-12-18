import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { notifyUser } from "@/lib/push";

type Ctx = { params: Promise<{ id: string }> };

const STATUS_VALUES = ["NEW", "IN_PROGRESS", "ANSWERED", "CLOSED"] as const;

const patchSchema = z.object({
  status: z.enum(STATUS_VALUES).optional(),
  sellerNote: z.string().trim().max(2000).optional(),
});

const noteSchema = z.object({
  body: z.string().trim().min(2, "متن یادداشت باید حداقل ۲ حرف باشد").max(1000),
});

/** POST: add a seller note to the purchase inquiry. */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const inquiry = await db.purchaseInquiry.findUnique({ where: { id } });
  if (!inquiry) return fail("درخواست خرید یافت نشد", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);

  const note = await db.requestNote.create({
    data: { body: parsed.data.body, inquiryId: id, authorId: admin.id },
  });
  await logAudit(admin.id, "add_note", "purchaseInquiry", id);
  return ok(note, 201);
}

/** PATCH: change status and/or seller note. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const inquiry = await db.purchaseInquiry.findUnique({ where: { id } });
  if (!inquiry) return fail("درخواست خرید یافت نشد", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);

  const updated = await db.purchaseInquiry.update({
    where: { id },
    data: parsed.data,
    include: {
      items: { orderBy: { id: "asc" } },
      notes: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  await logAudit(admin.id, "update_purchase_inquiry", "purchaseInquiry", id, parsed.data);

  if (inquiry.userId && (parsed.data.sellerNote !== undefined || parsed.data.status !== undefined)) {
    await notifyUser(inquiry.userId, {
      title: "پاسخ جدید فروشگاه بلو هوم",
      body: parsed.data.sellerNote?.trim()
        ? parsed.data.sellerNote.trim().slice(0, 150)
        : "وضعیت درخواست خرید شما به‌روزرسانی شد.",
      url: "/account/requests",
    }).catch((error) => console.error("BLUE_HOME_CUSTOMER_PUSH_ERROR", error));
  }

  return ok(updated);
}

/** DELETE: permanently remove a purchase inquiry and its dependent items/notes. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const inquiry = await db.purchaseInquiry.findUnique({
    where: { id },
    select: { id: true, code: true, userId: true },
  });
  if (!inquiry) return fail("درخواست خرید یافت نشد", 404);

  await db.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "delete_purchase_inquiry",
        entity: "purchaseInquiry",
        entityId: inquiry.id,
        details: JSON.stringify({ code: inquiry.code, userId: inquiry.userId }),
      },
    });
    await tx.purchaseInquiry.delete({ where: { id: inquiry.id } });
  });

  return ok({ id: inquiry.id, deleted: true });
}
