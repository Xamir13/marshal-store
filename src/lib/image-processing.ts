import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import sharp from "sharp";

/**
 * MARSHALL product-image ingestion.
 *
 * Per the store owner's requirements there is NO AI background removal and
 * no automatic background erasure of any kind. The uploaded product photo is
 * preserved exactly as it looks:
 *   1. EXIF orientation is honored (a rotated phone shot is not "modified",
 *      it is displayed the way the photographer intended).
 *   2. The image is downscaled to a bounded resolution for storage weight
 *      only — content, colors, background and proportions stay untouched.
 *   3. The standardized MARSHALL brand template
 *      (/brand/product-bg-template.png) is applied at DISPLAY time by the
 *      reusable <ProductImage> component, so the original file is never
 *      recomposed or reconstructed.
 */

const MAX_MAIN_IMAGE_SIZE = 1600; // storage bound; aspect ratio & content preserved

const PRODUCTS_ROOT = path.join(process.cwd(), "public", "uploads", "products");

export interface ProductImageProcessingResult {
  ok: boolean;
  /** URL of the archived original upload (also the displayed image). */
  originalUrl?: string;
  /** Display URL — identical to originalUrl: the original is what shoppers see. */
  processedUrl?: string;
  /** Always false: background removal is no longer part of the pipeline. */
  bgRemoved?: boolean;
  error?: string;
}

/**
 * Normalize (orientation + size bound) and archive a freshly uploaded
 * product photo WITHOUT altering its appearance or background.
 */
export async function processProductImageUpload(
  file: File
): Promise<ProductImageProcessingResult> {
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const normalized = await sharp(buffer, { failOn: "none" })
      .rotate() // honor EXIF orientation only
      .resize({
        width: MAX_MAIN_IMAGE_SIZE,
        height: MAX_MAIN_IMAGE_SIZE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();

    const name = `${randomUUID()}.png`;
    const dir = path.join(PRODUCTS_ROOT, "original");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), normalized);
    const url = `/uploads/products/original/${name}`;

    return {
      ok: true,
      originalUrl: url,
      processedUrl: url,
      bgRemoved: false,
    };
  } catch (error) {
    return {
      ok: false,
      bgRemoved: false,
      error: `بارگذاری تصویر ناموفق بود${(error as Error)?.message ? `: ${(error as Error).message}` : ""}`,
    };
  }
}
