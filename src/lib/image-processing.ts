import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { put } from "@vercel/blob";
import sharp from "sharp";

/**
 * BLUE HOME product-image ingestion.
 *
 * Product images are normalized (EXIF orientation + size bound only) and
 * stored in Vercel Blob in production. Local development keeps using
 * public/uploads so the same project remains easy to run locally.
 *
 * No AI background removal or image reconstruction is performed.
 */

const MAX_MAIN_IMAGE_SIZE = 1600;
const PRODUCTS_ROOT = path.join(process.cwd(), "public", "uploads", "products");

export interface ProductImageProcessingResult {
  ok: boolean;
  originalUrl?: string;
  processedUrl?: string;
  bgRemoved?: boolean;
  error?: string;
}

/** Normalize and persist a product photo without changing its appearance. */
export async function processProductImageUpload(
  file: File
): Promise<ProductImageProcessingResult> {
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const normalized = await sharp(buffer, { failOn: "none" })
      .rotate()
      .resize({
        width: MAX_MAIN_IMAGE_SIZE,
        height: MAX_MAIN_IMAGE_SIZE,
        fit: "inside",
        withoutEnlargement: true,
      })
      .png()
      .toBuffer();

    const name = `${randomUUID()}.png`;
    let url: string;

    if (process.env.VERCEL) {
      // Vercel Functions have a read-only filesystem. Store public media in Blob.
      const blob = await put(`uploads/products/original/${name}`, normalized, {
        access: "public",
        contentType: "image/png",
        addRandomSuffix: false,
        cacheControlMaxAge: 60 * 60 * 24 * 30,
      });
      url = blob.url;
    } else {
      // Local development fallback only. Never write to /var/task on Vercel.
      const dir = path.join(PRODUCTS_ROOT, "original");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, name), normalized);
      url = `/uploads/products/original/${name}`;
    }

    return {
      ok: true,
      originalUrl: url,
      processedUrl: url,
      bgRemoved: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown storage error";
    return {
      ok: false,
      bgRemoved: false,
      error: `بارگذاری تصویر ناموفق بود: ${message}`,
    };
  }
}
