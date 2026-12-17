import type { Metadata } from "next";
import { db } from "@/lib/db";
import { BrandDirectory, type BrandDirectoryItem } from "@/components/site/brand-directory";
import { EmptyState } from "@/components/shop/empty-state";

export const metadata: Metadata = {
  title: "برندها",
  description:
    "برندهای لوازم خانگی و الکترونیکی موجود در فروشگاه بلو هوم را بررسی کنید؛ محصولات هر برند و اطلاعات خرید را یک‌جا ببینید.",
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const brands = await db.brand.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });

  const items: BrandDirectoryItem[] = brands.map((brand) => ({
    id: brand.id,
    slug: brand.slug,
    title: brand.title,
    description: brand.description,
    logo: brand.logo,
    productCount: brand._count.products,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-6 space-y-2">
        <h1 className="text-page-title">برندها</h1>
        <p className="text-helper">
          محصولات اصلی و معتبر بازار را از میان برندهای فروشگاه بلو هوم انتخاب کنید؛ با جستجو یا
          فیلتر حرف اول، برند مورد نظرتان را پیدا کنید.
        </p>
      </header>

      {items.length > 0 ? (
        <BrandDirectory brands={items} />
      ) : (
        <EmptyState
          title="برندی ثبت نشده است"
          description="برندهای فروشگاه به‌زودی از پنل مدیریت اضافه می‌شوند."
        />
      )}
    </div>
  );
}
