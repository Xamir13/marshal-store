"use client";

import Link from "next/link";
import { BadgePercent, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/shop/product-image";
import { FavoriteButton } from "@/components/shop/favorite-button";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
import { AVAILABILITY, type ProductCardData } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The store sells through phone-inquiry: no numeric prices anywhere. */
export function PriceCall({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center justify-center gap-2 rounded-lg bg-muted px-3 py-2",
        compact ? "text-sm" : "py-3 text-base"
      )}
    >
      <BadgePercent className="size-4 shrink-0 text-primary" aria-hidden />
      <span className="min-w-0 truncate font-bold text-primary">قیمت فقط با تماس</span>
    </div>
  );
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const availability = AVAILABILITY[product.availability] ?? AVAILABILITY.IN_STOCK;
  const outOfStock = product.availability === "OUT_OF_STOCK";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-white">
        <Link
          href={`/products/${product.slug}`}
          aria-label={`مشاهده جزئیات ${product.title}`}
          className="relative block size-full"
        >
          <ProductImage
            src={product.mainImage}
            alt={product.title}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            productClassName="transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute start-2 top-2 flex flex-col items-start gap-1">
          {product.flags.isSpecialOffer && (
            <Badge className="bg-brand-red text-white hover:bg-brand-red">پیشنهاد ویژه</Badge>
          )}
          {product.flags.isNewArrival && <Badge className="bg-primary hover:bg-primary">جدید</Badge>}
          {product.flags.isBestSeller && (
            <Badge className="bg-foreground text-background hover:bg-foreground">پرفروش</Badge>
          )}
          {product.flags.isPopular && (
            <Badge className="bg-amber-500 text-white hover:bg-amber-500">محبوب</Badge>
          )}
          {product.discountLabel && (
            <Badge className="border border-brand-red bg-white text-brand-red hover:bg-white">
              {product.discountLabel}
            </Badge>
          )}
        </div>

        {/* Favorite */}
        <div className="absolute end-2 top-2">
          <FavoriteButton productId={product.id} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
        <p className="truncate text-caption">
          {[product.brandTitle, product.categoryTitle].filter(Boolean).join(" • ") || "فروشگاه بلو هوم"}
        </p>
        <h3 className="min-h-10 text-sm font-bold leading-6 sm:min-h-12 sm:text-[15px]">
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 [overflow-wrap:anywhere] hover:text-primary"
          >
            {product.title}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="hidden line-clamp-2 text-helper sm:block">{product.shortDescription}</p>
        )}
        <p className={cn("flex min-w-0 items-center gap-1.5 text-xs font-medium", availability.className)}>
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              product.availability === "IN_STOCK" ? "bg-emerald-500" : "bg-muted-foreground/50"
            )}
            aria-hidden
          />
          <span className="truncate">{availability.label}</span>
        </p>

        <PriceCall compact />

        {/* Action row: never overflows — icons shrink, labels compact on phones */}
        <div className="mt-auto grid min-w-0 grid-cols-2 gap-1.5 pt-1 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            className="min-h-9 min-w-0 px-2 text-xs sm:h-8 sm:min-h-8 sm:px-3 sm:text-sm"
            asChild
          >
            <Link href={`/products/${product.slug}`} aria-label={`مشاهده جزئیات ${product.title}`}>
              <Eye className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 truncate">جزئیات</span>
            </Link>
          </Button>
          <AddToCartButton
            productId={product.id}
            disabled={outOfStock}
            className="min-h-9 px-2 text-xs sm:h-8 sm:min-h-8 sm:px-3 sm:text-sm"
          />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
