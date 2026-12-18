import { NextRequest } from "next/server";
import { logAudit, requireApiAdmin } from "@/lib/auth";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";
import { notifyUser } from "@/lib/push";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { supportMessageSchema, supportStatusSchema } from "@/lib/validations";
import { saveAttachment, validateAttachment } from "@/lib/attachments";
import {
  applyAdminReply,
  createMessage,
  findConversationWithUser,
  listMessages,
  markUnreadForAdmin,
  newId,
  updateConversationStatus,
} from "@/app/api/support/_data";

/** GET: full thread (customer info + messages); marks unreadForAdmin = 0. */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const { id } = await params;
  const found = await findConversationWithUser(id);
  if (!found) return fail("گفتگو یافت نشد", 404);

  const unreadBefore = found.conversation.unreadForAdmin;
  if (unreadBefore > 0) {
    await markUnreadForAdmin(found.conversation.id);
  }

  const messages = await listMessages(found.conversation.id);

  return ok({
    conversation: { ...found.conversation, unreadForAdmin: 0, user: found.user },
    messages,
  });
}

/** POST (multipart): admin reply — body text + optional attachment. */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const rl = rateLimit(
    `support:admin:${admin.id}`,
    RATE_LIMITS.supportAdminReply.limit,
    RATE_LIMITS.supportAdminReply.windowMs
  );
  if (!rl.ok) {
    return fail(`تعداد پاسخ‌های ارسالی زیاد است؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);
  }

  const { id } = await params;
  const found = await findConversationWithUser(id);
  if (!found) return fail("گفتگو یافت نشد", 404);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const bodyField = form.get("body");
  const body = typeof bodyField === "string" ? bodyField : "";
  const fileField = form.get("attachment");
  const file = fileField instanceof File && fileField.size > 0 ? fileField : null;

  const parsed = supportMessageSchema.safeParse({ body, hasAttachment: file !== null });
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);

  let ext = "";
  if (file) {
    const validation = await validateAttachment(file);
    if (!validation.ok) return fail(validation.error ?? "فایل پیوست مجاز نیست", 415);
    ext = validation.ext ?? "";
  }

  const messageId = newId();
  let savedMeta: Awaited<ReturnType<typeof saveAttachment>> | null = null;
  if (file) {
    try {
      savedMeta = await saveAttachment(file, found.conversation.id, ext, messageId);
    } catch {
      return fail("ذخیره فایل پیوست ناموفق بود؛ دوباره تلاش کنید", 500);
    }
  }

  const message = await createMessage({
    conversationId: found.conversation.id,
    senderRole: "ADMIN",
    body: parsed.data.body,
    attachment: savedMeta
      ? { name: savedMeta.displayName, size: savedMeta.size }
      : null,
    pregeneratedId: messageId,
  });

  await applyAdminReply(found.conversation.id);

  await notifyUser(found.conversation.userId, {
    title: "پاسخ جدید پشتیبانی بلو هوم",
    body: parsed.data.body.trim().slice(0, 150) || "یک فایل پیوست از پشتیبانی دریافت کردید.",
    url: "/account",
  }).catch((error) => console.error("BLUE_HOME_CUSTOMER_PUSH_ERROR", error));

  await logAudit(admin.id, "SUPPORT_ADMIN_REPLY", "SupportMessage", message.id, {
    conversationId: found.conversation.id,
    hasAttachment: Boolean(savedMeta),
    result: "SUCCESS",
    actorRole: "ADMIN",
    actorName: admin.firstName + " " + admin.lastName,
  });

  return ok({ message, conversation: { id: found.conversation.id, status: "WAITING_FOR_CUSTOMER" } }, 201);
}

/** PATCH: update conversation status from the allowed set. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const { id } = await params;
  const found = await findConversationWithUser(id);
  if (!found) return fail("گفتگو یافت نشد", 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = supportStatusSchema.safeParse(body);
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);

  await updateConversationStatus(found.conversation.id, parsed.data.status);

  await logAudit(admin.id, "SUPPORT_STATUS_CHANGED", "SupportConversation", found.conversation.id, {
    from: found.conversation.status,
    to: parsed.data.status,
  });

  return ok({ conversation: { id: found.conversation.id, status: parsed.data.status } });
}
