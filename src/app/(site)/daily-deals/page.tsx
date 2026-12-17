import type { Metadata } from "next";
import { Zap } from "lucide-react";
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
    title: "پیشنهادهای شگفت‌انگیز",
    description: "پیشنهادهای شگفت‌انگیز و محصولات منتخب فروشگاه بلو هوم را دنبال کنید؛ شرایط، قیمت و موجودی هر کالا را تلفنی استعلام بگیرید.",
    alternates: {
      canonical: page > 1 ? `/daily-deals?page=${page}` : "/daily-deals",
    },
  };
}

export default async function DailyDealsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await queryProducts({ flag: "daily-deal", page });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-8 flex flex-wrap items-center gap-4 rounded-xl bg-brand-red-soft p-5 sm:p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-red text-white shadow-md shadow-brand-red/30">
          <Zap className="size-7" aria-hidden />
        </span>
        <div>
          <h1 className="text-page-title">پیشنهادهای شگفت‌انگیز</h1>
          <p className="mt-1 text-helper">
            فرصت‌های محدود خرید با شرایط استثنایی؛ پیشنهادهای شگفت‌انگیز را از دست ندهید.
          </p>
        </div>
        {result.total > 0 && (
          <p className="ms-auto rounded-full bg-brand-red px-4 py-1.5 text-sm font-bold text-white">
            {toFaDigits(result.total)} پیشنهاد شگفت‌انگیز
          </p>
        )}
      </header>

      <section aria-label="پیشنهادهای شگفت‌انگیز">
        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              makeHref={(p) => (p > 1 ? `/daily-deals?page=${p}` : "/daily-deals")}
            />
          </>
        ) : (
          <EmptyState
            title="در حال حاضر پیشنهاد شگفت‌انگیزی فعال نیست"
            description="پیشنهادهای شگفت‌انگیز روزانه به‌زودی در این صفحه قرار می‌گیرند."
          />
        )}
      </section>
    </div>
  );
}
