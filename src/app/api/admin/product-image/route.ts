import { NextRequest } from "next/server";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { processProductImageUpload } from "@/lib/image-processing";
import { getExtension, validateMedia } from "@/lib/media-storage";

/**
 * Product main-image ingestion for the admin panel.
 *
 * POST multipart/form-data (field "file"):
 *   the original upload is archived untouched (orientation + size bound
 *   only — no AI background removal, no cutout) and returned for admin
 *   preview. The BLUE HOME brand template is applied automatically at
 *   display time by the reusable <ProductImage> component, so the stored
 *   product photo always keeps its original appearance.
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

  const ext = getExtension(file.name);
  if (ext === "gif") {
    return fail("تصویر اصلی محصول باید JPG، PNG یا WebP باشد؛ GIF برای این بخش پذیرفته نمی‌شود", 422);
  }
  const validation = await validateMedia(file, "image");
  if (!validation.ok || validation.kind !== "image") {
    return fail(validation.error ?? "فایل تصویری مجاز نیست", 422);
  }

  const result = await processProductImageUpload(file);
  if (!result.ok) {
    return fail(result.error ?? "بارگذاری تصویر ناموفق بود", 502, {
      originalUrl: result.originalUrl ?? null,
    });
  }

  await logAudit(admin.id, "upload", "productImage", result.processedUrl, {
    originalUrl: result.originalUrl,
    size: file.size,
  });
  return ok(result, 201);
}
