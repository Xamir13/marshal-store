import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * MARSHALL standardized product-image presentation.
 *
 * Every product image on the site is displayed on the exact uploaded brand
 * template (public/brand/product-bg-template.png) — a persistent brand asset
 * that is never deleted during data cleanups.
 *
 * Behavior (deliberate, per the store owner's requirements):
 *  - The template poster is ALWAYS shown in full (object-contain, never
 *    cropped) so the brand arc and the MARSHAL wordmark stay intact.
 *  - The original product photo is preserved untouched: it is centered and
 *    scaled inside the template's clear white band (y ≈ 36%..82% of the
 *    poster) with object-contain — NO AI background removal, no cutout, no
 *    artificial reconstruction of the product.
 *  - The same treatment is applied everywhere product images appear (cards,
 *    detail galleries, comparison, cart, favorites, search suggestions and
 *    the admin panel) so dimensions, aspect ratio and placement stay
 *    consistent across the whole application.
 */

/** Persistent uploaded brand template — the default canvas for all product images. */
export const PRODUCT_BG_TEMPLATE = "/brand/product-bg-template.png";

/** Vertical center of the template's clear white band (between arc and wordmark). */
const PRODUCT_CENTER_Y = "58%";

interface ProductImageProps {
  /** Product photo URL (original upload — never altered). */
  src?: string | null;
  alt: string;
  /** next/image sizes hint for responsive loading. */
  sizes?: string;
  priority?: boolean;
  quality?: number;
  /** Extra classes for the outer canvas container. */
  className?: string;
  /** Extra classes for the product <Image> element itself. */
  productClassName?: string;
  /**
   * Compact variant for small thumbnails (search suggestions, cart rows):
   * the product takes proportionally more room while the template stays
   * fully visible.
   */
  compact?: boolean;
  /** Custom label shown when there is no product image. */
  emptyLabel?: string;
  /**
   * When true the canvas fills its nearest positioned parent (absolute
   * inset-0) instead of defining its own square aspect ratio — used by the
   * product gallery stage where the parent already controls the shape.
   */
  fillContainer?: boolean;
}

export function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  quality,
  className,
  productClassName,
  compact = false,
  emptyLabel = "بدون تصویر",
  fillContainer = false,
}: ProductImageProps) {
  const hasImage = typeof src === "string" && src.length > 0;

  return (
    <span
      className={cn(
        "relative block overflow-hidden bg-white",
        fillContainer ? "absolute inset-0" : "aspect-square",
        className
      )}
    >
      {/* Brand template canvas — the exact uploaded poster, always fully visible */}
      <Image
        src={PRODUCT_BG_TEMPLATE}
        alt=""
        aria-hidden
        fill
        sizes={sizes}
        className="pointer-events-none select-none object-contain"
      />

      {hasImage ? (
        /* Original product photo — centered in the clear band, proportions intact */
        <span
          className={cn(
            "absolute left-1/2 -translate-x-1/2 -translate-y-1/2",
            compact ? "h-[46%] w-[80%]" : "h-[42%] w-[66%]"
          )}
          style={{ top: PRODUCT_CENTER_Y }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            quality={quality}
            sizes={sizes}
            className={cn("object-contain", productClassName)}
          />
        </span>
      ) : (
        <span
          aria-hidden
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-caption"
          style={{ top: PRODUCT_CENTER_Y }}
        >
          {emptyLabel}
        </span>
      )}
    </span>
  );
}
