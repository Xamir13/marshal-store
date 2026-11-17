import { NextRequest } from "next/server";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { saveMedia, validateMedia } from "@/lib/media-storage";

/**
 * Generic admin media upload (images & videos) used across the admin panel:
 * category images, brand logos, banners, stories, videos, guides...
 * POST multipart/form-data with a single "file" field.
 */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return fail("فایلی برای بارگذاری ارسال نشده است", 400);
  }

  const validation = await validateMedia(file, "both");
  if (!validation.ok || !validation.ext || !validation.kind) {
    return fail(validation.error ?? "فایل مجاز نیست", 422);
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { url } = await saveMedia(buffer, validation.ext, validation.kind);
    await logAudit(admin.id, "upload", "media", url, { kind: validation.kind, size: file.size });
    return ok({ url }, 201);
  } catch {
    return fail("ذخیره‌سازی فایل ناموفق بود؛ لطفاً دوباره تلاش کنید", 500);
  }
}
