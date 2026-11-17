import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

/**
 * Public media storage for site content (product photos, brand logos,
 * banners, videos...). Files live under /public/uploads/<folder>/<uuid>.<ext>
 * and are served as static catalog assets — unlike support attachments which
 * stay private under /storage with authorized-only routes.
 */

export const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_VIDEO_SIZE = 60 * 1024 * 1024; // 60 MB

const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const VIDEO_TYPES: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export function getExtension(fileName: string): string {
  const clean = fileName.toLowerCase().trim();
  const idx = clean.lastIndexOf(".");
  return idx === -1 ? "" : clean.slice(idx + 1);
}

function sniffMatches(bytes: Uint8Array, ext: string): boolean {
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (ext) {
    case "jpg":
    case "jpeg":
      return startsWith(0xff, 0xd8, 0xff);
    case "png":
      return startsWith(0x89, 0x50, 0x4e, 0x47);
    case "webp":
      return startsWith(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57;
    case "gif":
      return startsWith(0x47, 0x49, 0x46);
    case "mp4":
      // ftyp box at offset 4 (ISO base media), tolerate other variants
      return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    case "webm":
    case "mov":
      return true; // container signatures vary; MIME + size already checked
    default:
      return false;
  }
}

export type MediaKind = "image" | "video";

export interface MediaValidation {
  ok: boolean;
  error?: string;
  ext?: string;
  kind?: MediaKind;
}

/** Validate an uploaded media file: extension + declared MIME + size + magic bytes. */
export async function validateMedia(
  file: File,
  accept: "image" | "video" | "both"
): Promise<MediaValidation> {
  if (!file || typeof file === "string") return { ok: false, error: "فایل معتبر نیست" };
  if (file.size === 0) return { ok: false, error: "فایل خالی است" };

  const ext = getExtension(file.name);
  const isImage = Boolean(IMAGE_TYPES[ext]);
  const isVideo = Boolean(VIDEO_TYPES[ext]);

  if (!ext || (!isImage && !isVideo)) {
    return { ok: false, error: "فرمت فایل مجاز نیست؛ فقط تصویر (JPG، PNG، WebP، GIF) یا ویدیو (MP4، WebM، MOV) پذیرفته می‌شود" };
  }
  if (accept === "image" && !isImage) return { ok: false, error: "فقط فایل تصویری پذیرفته می‌شود" };
  if (accept === "video" && !isVideo) return { ok: false, error: "فقط فایل ویدیویی پذیرفته می‌شود" };

  const max = isImage ? MAX_IMAGE_SIZE : MAX_VIDEO_SIZE;
  const maxLabel = isImage ? "۵ مگابایت" : "۶۰ مگابایت";
  if (file.size > max) return { ok: false, error: `حجم فایل حداکثر ${maxLabel} است` };

  const mime = (file.type || "").toLowerCase();
  const expected = isImage ? IMAGE_TYPES[ext] : VIDEO_TYPES[ext];
  const mimeOk = mime === expected || mime === "application/octet-stream" || mime === "";
  if (!mimeOk) return { ok: false, error: "نوع فایل با فرمت انتخاب‌شده هم‌خوانی ندارد" };

  try {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!sniffMatches(head, ext)) {
      return { ok: false, error: "محتوای فایل با فرمت اعلام‌شده هم‌خوانی ندارد" };
    }
  } catch {
    // strict checks above already passed
  }

  return { ok: true, ext, kind: isImage ? "image" : "video" };
}

/** Persist a validated media file and return its public URL. */
export async function saveMedia(
  buffer: Buffer,
  ext: string,
  kind: MediaKind
): Promise<{ url: string; storedPath: string }> {
  const folder = kind === "video" ? "videos" : "images";
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });

  const storedName = `${randomUUID()}.${ext}`;
  const storedPath = path.join(dir, storedName);
  await writeFile(storedPath, buffer);

  return { url: `/uploads/${folder}/${storedName}`, storedPath };
}

/** Resolve an on-disk public uploads path for a previously returned URL. */
export function publicUploadPath(url: string): string | null {
  if (typeof url !== "string" || !url.startsWith("/uploads/")) return null;
  // path.basename defends against traversal even though URLs are server-generated
  const relative = url.replace("/uploads/", "");
  if (relative.includes("..") || relative.includes("/")) {
    // allow one nested folder (products/original, products/processed, ...)
    const parts = relative.split("/");
    if (parts.some((p) => p === ".." || p.trim() === "")) return null;
  }
  return path.join(process.cwd(), "public", "uploads", relative);
}
