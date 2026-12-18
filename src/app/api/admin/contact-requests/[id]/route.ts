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
  sellerReply: z.string().trim().max(2000).optional(),
});

const noteSchema = z.object({
  body: z.string().trim().min(2, "متن یادداشت باید حداقل ۲ حرف باشد").max(1000),
});

/** POST: add an internal note to the request. */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const request = await db.contactRequest.findUnique({ where: { id } });
  if (!request) return fail("درخواست یافت نشد", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const parsed = noteSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);

  const note = await db.requestNote.create({
    data: {
      body: parsed.data.body,
      contactRequestId: id,
      authorId: admin.id,
    },
  });
  await logAudit(admin.id, "add_note", "contactRequest", id);
  return ok(note, 201);
}

/** PATCH: change status and/or seller note. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const request = await db.contactRequest.findUnique({ where: { id } });
  if (!request) return fail("درخواست یافت نشد", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);

  const updated = await db.contactRequest.update({
    where: { id },
    data: parsed.data,
    include: { notes: { orderBy: { createdAt: "desc" }, take: 10 } },
  });
  await logAudit(admin.id, "update_contact_request", "contactRequest", id, parsed.data);

  if (request.userId && (parsed.data.sellerReply !== undefined || parsed.data.status !== undefined)) {
    await notifyUser(request.userId, {
      title: "پاسخ جدید فروشگاه بلو هوم",
      body: parsed.data.sellerReply?.trim()
        ? parsed.data.sellerReply.trim().slice(0, 150)
        : "وضعیت درخواست تماس شما به‌روزرسانی شد.",
      url: "/account/requests",
    }).catch((error) => console.error("BLUE_HOME_CUSTOMER_PUSH_ERROR", error));
  }

  return ok(updated);
}

/** DELETE: permanently remove a contact request and its internal notes. */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { id } = await ctx.params;

  const contactRequest = await db.contactRequest.findUnique({
    where: { id },
    select: { id: true, code: true, phone: true, userId: true },
  });
  if (!contactRequest) return fail("درخواست تماس یافت نشد", 404);

  await db.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: {
        userId: admin.id,
        action: "delete_contact_request",
        entity: "contactRequest",
        entityId: contactRequest.id,
        details: JSON.stringify({
          code: contactRequest.code,
          phone: contactRequest.phone,
          userId: contactRequest.userId,
        }),
      },
    });
    await tx.contactRequest.delete({ where: { id: contactRequest.id } });
  });

  return ok({ id: contactRequest.id, deleted: true });
}
