import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { queryProducts } from "@/lib/products";
import { toFaDigits } from "@/lib/format";
import { ProductGrid } from "@/components/shop/product-card";
import { EmptyState } from "@/components/shop/empty-state";
import { Pagination } from "@/components/shop/pagination";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}): Promise<Metadata> {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  return {
    title: "جدیدترین محصولات",
    description: "تازه‌ترین لوازم خانگی و کالاهای الکترونیکی اضافه‌شده به فروشگاه بلو هوم را ببینید؛ برای استعلام قیمت و موجودی تماس بگیرید.",
    alternates: {
      canonical: page > 1 ? `/new-arrivals?page=${page}` : "/new-arrivals",
    },
  };
}

export default async function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await queryProducts({ flag: "new-arrival", page });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary shadow-sm">
          <Sparkles className="size-7" aria-hidden />
        </span>
        <div>
          <h1 className="text-page-title">جدیدترین محصولات</h1>
          <p className="mt-1 text-helper">
            تازه‌ترین کالاهایی که به فروشگاه بلو هوم اضافه شده‌اند؛ زودتر از همه جدیدها را ببینید.
          </p>
        </div>
        {result.total > 0 && (
          <p className="ms-auto rounded-full bg-brand-blue-soft px-4 py-1.5 text-sm font-bold text-primary">
            {toFaDigits(result.total)} محصول جدید
          </p>
        )}
      </header>

      <section aria-label="محصولات جدید">
        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              makeHref={(p) => (p > 1 ? `/new-arrivals?page=${p}` : "/new-arrivals")}
            />
          </>
        ) : (
          <EmptyState
            title="در حال حاضر محصول جدیدی ثبت نشده است"
            description="محصولات جدید به‌زودی در این صفحه قرار می‌گیرند."
          />
        )}
      </section>
    </div>
  );
}
