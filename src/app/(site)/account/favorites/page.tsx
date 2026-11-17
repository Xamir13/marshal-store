import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { toCardData } from "@/lib/products";
import { ProductGrid } from "@/components/shop/product-card";
import { SectionHeading } from "@/components/shop/section-heading";
import { EmptyState } from "@/components/shop/empty-state";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "علاقه‌مندی‌ها",
};

/** Customer favorites rendered with the shared product card grid. */
export default async function FavoritesPage() {
  const user = await requirePageUser("/account/favorites");

  const favorites = await db.favorite.findMany({
    where: { userId: user.id },
    include: {
      product: {
        include: {
          brand: { select: { title: true, slug: true } },
          category: { select: { title: true, slug: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Only show favorites whose product is still active in the catalog.
  const products = favorites
    .filter((favorite) => favorite.product.isActive)
    .map((favorite) => toCardData(favorite.product));

  return (
    <div>
      <SectionHeading
        title="علاقه‌مندی‌های من"
        subtitle={
          products.length > 0
            ? "محصولاتی که با نشان قلب نشان‌گذاری کرده‌اید"
            : undefined
        }
      />

      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <EmptyState
          title="لیست علاقه‌مندی خالی است"
          description="با زدن نشان قلب روی محصولات، آن‌ها را در این فهرست ذخیره کنید تا بعداً پیدا کنید."
          action={
            <Button asChild>
              <Link href="/products">مشاهده محصولات</Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
