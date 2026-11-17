import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";

/**
 * Public media storage for product galleries, category images, brand logos,
 * banners, stories and videos. Production files are stored in Vercel Blob;
 * local development uses public/uploads as before.
 */

// Vercel server uploads are limited to 4.5 MB per request. Keep images below
// that limit with room for multipart/form-data overhead.
export const MAX_IMAGE_SIZE = 4 * 1024 * 1024;
export const MAX_VIDEO_SIZE = 4 * 1024 * 1024;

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
      return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
    case "webm":
    case "mov":
      return true;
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
  const maxLabel = "۴ مگابایت";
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
    // The extension, MIME and size checks above already passed.
  }

  return { ok: true, ext, kind: isImage ? "image" : "video" };
}

function getContentType(ext: string, kind: MediaKind): string {
  return kind === "image"
    ? IMAGE_TYPES[ext] ?? "application/octet-stream"
    : VIDEO_TYPES[ext] ?? "application/octet-stream";
}

/** Persist validated public media and return the public URL. */
export async function saveMedia(
  buffer: Buffer,
  ext: string,
  kind: MediaKind
): Promise<{ url: string; storedPath: string }> {
  const folder = kind === "video" ? "videos" : "images";
  const storedName = `${randomUUID()}.${ext}`;

  if (process.env.VERCEL) {
    const blob = await put(`uploads/${folder}/${storedName}`, buffer, {
      access: "public",
      contentType: getContentType(ext, kind),
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    // storedPath is retained for call-site compatibility; it is a Blob pathname,
    // not a local filesystem path, when running on Vercel.
    return { url: blob.url, storedPath: blob.pathname };
  }

  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  const storedPath = path.join(dir, storedName);
  await writeFile(storedPath, buffer);
  return { url: `/uploads/${folder}/${storedName}`, storedPath };
}

/** Resolve a legacy local /uploads URL; Blob URLs are already absolute URLs. */
export function publicUploadPath(url: string): string | null {
  if (typeof url !== "string" || !url.startsWith("/uploads/")) return null;
  const relative = url.slice("/uploads/".length);
  const parts = relative.split("/");
  if (parts.some((part) => part === ".." || part.trim() === "")) return null;
  return path.join(process.cwd(), "public", "uploads", relative);
}
