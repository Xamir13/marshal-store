import Image from "next/image";
import { cn } from "@/lib/utils";

/** Exact BLUE HOME product-poster image supplied by the store owner. */
export const PRODUCT_BG_TEMPLATE = "/brand/blue-home-product-background.svg";

interface ProductImageProps {
  /** Original product photo URL; it remains unchanged in storage. */
  src?: string | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  quality?: number;
  className?: string;
  productClassName?: string;
  /** Small cart/search/list previews stay crop-safe and uncluttered. */
  compact?: boolean;
  emptyLabel?: string;
  /** Fill a positioned parent; normal parent must use the poster's 2:3 ratio. */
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
        fillContainer ? "absolute inset-0" : compact ? "aspect-square" : "aspect-[2/3]",
        className
      )}
    >
      {compact ? (
        hasImage ? (
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            quality={quality}
            sizes={sizes}
            className={cn("object-contain p-1", productClassName)}
           unoptimized />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-1 text-center text-[10px] leading-4 text-muted-foreground">
            {emptyLabel}
          </span>
        )
      ) : (
        <>
          <Image
            src={PRODUCT_BG_TEMPLATE}
            alt=""
            fill
            priority={priority}
            sizes={sizes ?? "(max-width: 640px) 50vw, 25vw"}
            className="pointer-events-none select-none object-fill"
           unoptimized />

          {hasImage ? (
            <span className="absolute left-[3.5%] top-[35.1%] h-[18.1%] w-[93%]">
              <Image
                src={src}
                alt={alt}
                fill
                priority={priority}
                quality={quality}
                sizes={sizes}
                className={cn("object-contain", productClassName)}
               unoptimized />
            </span>
          ) : (
            <span className="absolute left-[8%] top-[42%] grid h-[8%] w-[84%] place-items-center text-center text-xs text-muted-foreground">
              {emptyLabel}
            </span>
          )}
        </>
      )}
    </span>
  );
}
