import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * BLUE HOME product-image presentation.
 *
 * The original product photo stays untouched and is always rendered with
 * object-contain. The old Marshall poster template is no longer used;
 * the exact BLUE HOME logo is displayed as a clean brand signature below it.
 */

export const PRODUCT_BG_TEMPLATE = "/brand/blue-home-logo.webp";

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
  /** Compact variant for small thumbnails (search suggestions, cart rows). */
  compact?: boolean;
  /** Custom label shown when there is no product image. */
  emptyLabel?: string;
  /** Fill the nearest positioned parent instead of defining an aspect ratio. */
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
      {hasImage ? (
        <span
          className={cn(
            "absolute left-1/2 top-3 -translate-x-1/2",
            compact
              ? "bottom-[34%] w-[88%]"
              : "bottom-[36%] w-[82%]"
          )}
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
          className="absolute inset-x-2 top-[38%] -translate-y-1/2 text-center text-caption"
        >
          {emptyLabel}
        </span>
      )}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1/2 h-[33%] w-[58%] -translate-x-1/2"
      >
        <Image
          src={PRODUCT_BG_TEMPLATE}
          alt=""
          fill
          sizes={sizes ?? "(max-width: 640px) 140px, 220px"}
          className="select-none object-contain"
        />
      </span>
    </span>
  );
}
