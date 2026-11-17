import { NextRequest } from "next/server";
import { createReadStream, statSync } from "fs";
import { Readable } from "stream";
import { requireApiUser } from "@/lib/auth";
import { fail } from "@/lib/api";
import { attachmentPath } from "@/lib/attachments";
import { findMessageWithConversation } from "@/app/api/support/_data";

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  txt: "text/plain; charset=utf-8",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/**
 * GET: authorized attachment download.
 * - Admins can download every attachment.
 * - Customers can only download attachments inside their own conversation.
 * Files live outside /public, so this route is the single access point.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  const user = await requireApiUser();
  if (!user) return fail("برای دریافت فایل پیوست وارد حساب کاربری شوید", 401);

  const { messageId } = await params;
  if (!messageId) return fail("پیام یافت نشد", 404);

  const found = await findMessageWithConversation(messageId);
  if (!found || !found.message.attachmentUrl) return fail("فایل پیوست یافت نشد", 404);

  const isAdmin = user.role === "ADMIN";
  if (!isAdmin && found.conversationUserId !== user.id) {
    return fail("شما به این فایل پیوست دسترسی ندارید", 403);
  }

  // Files are stored as <messageId>.<ext> inside the conversation directory,
  // so the disk path is derived deterministically from the message itself.
  const ext = found.message.attachmentName
    ? (found.message.attachmentName.split(".").pop() ?? "").toLowerCase()
    : "";
  const filePath = attachmentPath(found.conversationId, `${messageId}.${ext}`);

  let size = 0;
  try {
    size = statSync(filePath).size;
  } catch {
    return fail("فایل پیوست روی سرور یافت نشد", 404);
  }

  const mime = MIME_BY_EXT[ext] ?? "application/octet-stream";
  // RFC 5987 encoding for the (possibly Persian) file name
  const encodedName = encodeURIComponent(found.message.attachmentName ?? "attachment");
  const asciiFallback =
    found.message.attachmentName?.replace(/[^\x20-\x7e]/g, "_") ?? "attachment";

  const stream = Readable.toWeb(createReadStream(filePath)) as ReadableStream;
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Content-Length": String(size),
      "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
