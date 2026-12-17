import type { Metadata } from "next";
import { BadgePercent } from "lucide-react";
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
    title: "پیشنهادهای ویژه",
    description: "محصولات منتخب و پیشنهادهای ویژه فروشگاه بلو هوم را ببینید؛ برای آگاهی از قیمت، موجودی و شرایط فروش با کارشناسان فروش تماس بگیرید.",
    alternates: {
      canonical: page > 1 ? `/offers?page=${page}` : "/offers",
    },
  };
}

export default async function OffersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const result = await queryProducts({ flag: "special-offer", page });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <header className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border border-brand-red/30 bg-brand-red-soft p-5 sm:p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-red text-white shadow-md">
          <BadgePercent className="size-7" aria-hidden />
        </span>
        <div>
          <h1 className="text-page-title">پیشنهادهای ویژه</h1>
          <p className="mt-1 text-helper">
            کالاهایی که با شرایط فروش استثنایی به مشتریان بلو هوم معرفی می‌شوند؛ برای اطلاع از شرایط هر کدام تماس بگیرید.
          </p>
        </div>
        {result.total > 0 && (
          <p className="ms-auto rounded-full bg-white px-4 py-1.5 text-sm font-bold text-brand-red">
            {toFaDigits(result.total)} پیشنهاد ویژه
          </p>
        )}
      </header>

      <section aria-label="محصولات پیشنهاد ویژه">
        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination
              page={result.page}
              totalPages={result.totalPages}
              makeHref={(p) => (p > 1 ? `/offers?page=${p}` : "/offers")}
            />
          </>
        ) : (
          <EmptyState
            title="در حال حاضر پیشنهاد ویژه‌ای ثبت نشده است"
            description="پیشنهادهای ویژه به‌زودی در این صفحه قرار می‌گیرند."
          />
        )}
      </section>
    </div>
  );
}
