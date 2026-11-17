import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

/**
 * Support-ticket attachment storage.
 *
 * Files live OUTSIDE /public (storage/attachments/<conversationId>/<uuid>.<ext>)
 * and are only reachable through the authorized route
 * GET /api/support/attachments/[messageId], which enforces ownership.
 */

export const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024; // 10 MB

export const ATTACHMENTS_ROOT = path.join(process.cwd(), "storage", "attachments");

/** extension -> allowed MIME types (generic octet-stream tolerated for docx/txt). */
const ALLOWED_TYPES: Record<string, string[]> = {
  pdf: ["application/pdf"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  txt: ["text/plain", "text/plain;charset=utf-8"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
  ],
};

const EXT_TO_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  txt: "text/plain",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** Persian labels for the client-facing accept attribute. */
export const ATTACHMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.docx";
export const ATTACHMENT_HINT =
  "فرمت‌های مجاز: PDF، تصویر (JPG، PNG، WebP)، متن و Word؛ حداکثر حجم ۱۰ مگابایت";

export interface AttachmentValidation {
  ok: boolean;
  error?: string;
  ext?: string;
}

function getExtension(fileName: string): string {
  const clean = fileName.toLowerCase().trim();
  const idx = clean.lastIndexOf(".");
  return idx === -1 ? "" : clean.slice(idx + 1);
}

/**
 * Best-effort magic-byte sniffing so a renamed .exe cannot pass as an image.
 * Signatures are checked when known for the extension; unknown signatures
 * (plain text / docx zip variants) are tolerated.
 */
function sniffMatches(buffer: ArrayBuffer, ext: string): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 12));
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (ext) {
    case "png":
      return startsWith(0x89, 0x50, 0x4e, 0x47);
    case "jpg":
    case "jpeg":
      return startsWith(0xff, 0xd8, 0xff);
    case "webp":
      return startsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    case "pdf":
      return startsWith(0x25, 0x50, 0x44, 0x46); // %PDF
    case "docx":
      return startsWith(0x50, 0x4b); // PK (zip container)
    default:
      return true; // txt & others: no reliable signature
  }
}

/** Validate a client-uploaded file: extension + MIME + size + basic signature. */
export async function validateAttachment(file: File): Promise<AttachmentValidation> {
  if (!file || typeof file === "string") {
    return { ok: false, error: "فایل پیوست معتبر نیست" };
  }
  if (file.size === 0) {
    return { ok: false, error: "فایل پیوست خالی است" };
  }
  if (file.size > MAX_ATTACHMENT_SIZE) {
    return { ok: false, error: "حجم فایل پیوست حداکثر ۱۰ مگابایت است" };
  }

  const ext = getExtension(file.name);
  if (!ext || !ALLOWED_TYPES[ext]) {
    return { ok: false, error: "فرمت فایل مجاز نیست؛ فقط PDF، تصویر، متن و Word پذیرفته می‌شود" };
  }

  const mime = (file.type || "").toLowerCase();
  const mimeOk =
    ALLOWED_TYPES[ext].includes(mime) || mime === "application/octet-stream" || mime === "";
  if (!mimeOk) {
    return { ok: false, error: "نوع فایل با فرمت انتخاب‌شده هم‌خوانی ندارد" };
  }

  // signature check on the first bytes (cheap, streamed via arrayBuffer slice)
  try {
    const head = await file.slice(0, 12).arrayBuffer();
    if (!sniffMatches(head, ext)) {
      return { ok: false, error: "محتوای فایل با فرمت اعلام‌شده هم‌خوانی ندارد" };
    }
  } catch {
    // ignore read issues; the strict checks above already passed
  }

  return { ok: true, ext };
}

/** Strip path separators / control chars from client-supplied display name. */
export function sanitizeFileName(name: string): string {
  const base = path.basename(name || "file").replace(/[\\/\x00-\x1f]/g, "").trim();
  return (base || "file").slice(0, 120);
}

export interface SavedAttachment {
  /** Absolute directory the file was written to (kept for future cleanup jobs). */
  storedName: string;
  /** Display name, sanitized — never used for path building. */
  displayName: string;
  size: number;
  mime: string;
}

/**
 * Persist an already-validated attachment under
 * storage/attachments/<conversationId>/<storedBaseName>.<ext> and return its
 * metadata. The stored base name defaults to a random UUID; the support
 * routes pass the pre-generated message id so the download route can derive
 * the on-disk path deterministically (the DB stores no disk filename).
 */
export async function saveAttachment(
  file: File,
  conversationId: string,
  ext: string,
  storedBaseName?: string
): Promise<SavedAttachment> {
  const dir = path.join(ATTACHMENTS_ROOT, conversationId);
  await mkdir(dir, { recursive: true });

  const storedName = `${storedBaseName ?? randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, storedName), buffer);

  return {
    storedName,
    displayName: sanitizeFileName(file.name),
    size: file.size,
    mime: EXT_TO_MIME[ext] ?? "application/octet-stream",
  };
}

/** Resolve the on-disk path of a stored attachment (conversation-scoped). */
export function attachmentPath(conversationId: string, storedName: string): string {
  // storedName is server-generated (uuid.ext) but be defensive anyway
  const safe = path.basename(storedName);
  return path.join(ATTACHMENTS_ROOT, conversationId, safe);
}
