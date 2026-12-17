import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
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
    title: "پرفروش‌ترین لوازم خانگی",
    description: "محصولات پرفروش فروشگاه بلو هوم را بررسی کنید و با دیدن مشخصات و ویژگی‌ها، انتخاب مناسب‌تری برای خانه داشته باشید.",
    alternates: {
      canonical: page > 1 ? `/best-sellers?page=${page}` : "/best-sellers",
    },
  };
}

export default async function BestSellersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await queryProducts({ flag: "best-seller", page });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary shadow-sm">
          <TrendingUp className="size-7" aria-hidden />
        </span>
        <div>
          <h1 className="text-page-title">پرفروش‌ترین‌ها</h1>
          <p className="mt-1 text-helper">
            کالاهایی که مشتریان فروشگاه بلو هوم بیش از همه انتخاب کرده‌اند؛ انتخاب‌های مطمئن برای شما.
          </p>
        </div>
        {result.total > 0 && (
          <p className="ms-auto rounded-full bg-brand-blue-soft px-4 py-1.5 text-sm font-bold text-primary">
            {toFaDigits(result.total)} محصول پرفروش
          </p>
        )}
      </header>

      <section aria-label="محصولات پرفروش">
        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              makeHref={(p) => (p > 1 ? `/best-sellers?page=${p}` : "/best-sellers")}
            />
          </>
        ) : (
          <EmptyState
            title="در حال حاضر محصول پرفروشی ثبت نشده است"
            description="فهرست پرفروش‌ترین‌ها به‌زودی در این صفحه قرار می‌گیرد."
          />
        )}
      </section>
    </div>
  );
}
