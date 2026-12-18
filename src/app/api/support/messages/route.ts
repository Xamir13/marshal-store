import { NextRequest } from "next/server";
import { logAudit, requireApiUser } from "@/lib/auth";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";
import { rateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { supportMessageSchema } from "@/lib/validations";
import { saveAttachment, validateAttachment } from "@/lib/attachments";
import { notifyAdmins } from "@/lib/push";
import {
  applyCustomerSend,
  createMessage,
  newId,
  upsertConversationForUser,
} from "@/app/api/support/_data";

/**
 * POST (multipart): send a customer message into the support conversation.
 * Fields: body (string, optional) + attachment (File, optional) — at least one.
 * Creates the conversation on first message; always senderRole=CUSTOMER.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const user = await requireApiUser();
  if (!user) return fail("برای استفاده از پشتیبانی وارد حساب کاربری شوید", 401);

  const rl = rateLimit(
    `support:user:${user.id}`,
    RATE_LIMITS.support.limit,
    RATE_LIMITS.support.windowMs
  );
  if (!rl.ok) {
    return fail(`تعداد پیام‌های ارسالی زیاد است؛ ${rl.retryAfterSec} ثانیه دیگر تلاش کنید`, 429);
  }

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

  const parsed = supportMessageSchema.safeParse({
    body,
    hasAttachment: file !== null,
  });
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);

  let ext = "";
  if (file) {
    const validation = await validateAttachment(file);
    if (!validation.ok) return fail(validation.error ?? "فایل پیوست مجاز نیست", 415);
    ext = validation.ext ?? "";
  }

  // One ongoing conversation per customer (userId is unique).
  const conversation = await upsertConversationForUser(user.id);

  const messageId = newId();
  let savedMeta: Awaited<ReturnType<typeof saveAttachment>> | null = null;
  if (file) {
    try {
      savedMeta = await saveAttachment(file, conversation.id, ext, messageId);
    } catch {
      return fail("ذخیره فایل پیوست ناموفق بود؛ دوباره تلاش کنید", 500);
    }
  }

  const message = await createMessage({
    conversationId: conversation.id,
    senderRole: "CUSTOMER",
    body: parsed.data.body,
    attachment: savedMeta
      ? { name: savedMeta.displayName, size: savedMeta.size }
      : null,
    pregeneratedId: messageId,
  });

  // Customer replied: reopen the thread (NEW / WAITING / RESOLVED / CLOSED → OPEN).
  await applyCustomerSend(conversation.id);

  await notifyAdmins({
    title: "پیام جدید پشتیبانی",
    body: `${user.firstName} ${user.lastName} پیام جدیدی فرستاد.`,
    url: "/admin/support",
  }).catch((error) => console.error("BLUE_HOME_ADMIN_PUSH_ERROR", error));

  await logAudit(user.id, "SUPPORT_MESSAGE_SENT", "SupportMessage", message.id, {
    conversationId: conversation.id,
    hasAttachment: Boolean(savedMeta),
    result: "SUCCESS",
    actorRole: user.role,
    actorName: user.firstName + " " + user.lastName,
  });

  return ok({ message }, 201);
}
