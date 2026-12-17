import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, SearchX, SlidersHorizontal, X } from "lucide-react";
import { db } from "@/lib/db";
import { queryProducts, type ProductFlag } from "@/lib/products";
import { toFaDigits } from "@/lib/format";
import { ProductGrid } from "@/components/shop/product-card";
import { EmptyState } from "@/components/shop/empty-state";
import { Pagination } from "@/components/shop/pagination";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SortSelect } from "./sort-select";
import { cn } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, createItemListJsonLd, serializeJsonLd } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Params>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const hasRefinements = Boolean(
    sp.q?.trim() || sp.category || sp.brand || sp.flag || sp.sort || (sp.page && sp.page !== "1")
  );

  return {
    title: "محصولات لوازم خانگی و الکترونیکی",
    description:
      "فهرست محصولات فروشگاه بلو هوم را بر اساس دسته‌بندی و برند بررسی کنید؛ مشخصات کالاها را ببینید و برای استعلام قیمت و موجودی تماس بگیرید.",
    alternates: { canonical: "/products" },
    ...(hasRefinements ? { robots: { index: false, follow: true } } : {}),
  };
}

const VALID_FLAGS: ProductFlag[] = [
  "featured",
  "best-seller",
  "daily-deal",
  "special-offer",
  "new-arrival",
  "popular",
  "discount",
];

const FLAG_LABELS: Record<ProductFlag, string> = {
  featured: "منتخب فروشگاه",
  "best-seller": "پرفروش‌ها",
  "daily-deal": "شگفت‌انگیز",
  "special-offer": "پیشنهاد ویژه",
  "new-arrival": "جدیدترین‌ها",
  popular: "محبوب‌ها",
  discount: "تخفیف‌دارها",
};

const VALID_SORTS = ["newest", "oldest", "title", "popular"] as const;
type SortKey = (typeof VALID_SORTS)[number];

type Params = {
  q?: string;
  category?: string;
  brand?: string;
  flag?: string;
  sort?: string;
  page?: string;
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;

  const q = sp.q?.trim() || "";
  const category = sp.category || "";
  const brand = sp.brand || "";
  const flag = VALID_FLAGS.includes(sp.flag as ProductFlag) ? (sp.flag as ProductFlag) : null;
  const sort: SortKey = VALID_SORTS.includes(sp.sort as SortKey) ? (sp.sort as SortKey) : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const [categories, brands, result] = await Promise.all([
    db.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: { slug: true, title: true },
    }),
    db.brand.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
      select: { slug: true, title: true },
    }),
    queryProducts({ q, categorySlug: category, brandSlug: brand, flag, sort, page }),
  ]);

  const catalogueUrl = absoluteUrl("/products");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${catalogueUrl}#collection`,
        url: catalogueUrl,
        name: "محصولات لوازم خانگی و الکترونیکی | فروشگاه بلو هوم",
        description:
          "فهرست محصولات فروشگاه بلو هوم را بر اساس دسته‌بندی و برند بررسی کنید؛ مشخصات کالاها را ببینید و برای استعلام قیمت و موجودی تماس بگیرید.",
        inLanguage: "fa-IR",
        mainEntity: createItemListJsonLd(
          result.items.map((item) => ({
            name: item.title,
            url: absoluteUrl(`/products/${item.slug}`),
            type: "Product" as const,
          }))
        ),
      },
      createBreadcrumbListJsonLd([
        { name: "خانه", url: absoluteUrl("/") },
        { name: "محصولات", url: catalogueUrl },
      ]),
    ],
  };

  /** Builds /products hrefs preserving every active filter except overridden keys. */
  const buildHref = (overrides: Record<string, string | null> = {}) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | null> = {
      q: q || null,
      category: category || null,
      brand: brand || null,
      flag: flag,
      sort: sort !== "newest" ? sort : null,
      page: page > 1 ? String(page) : null,
      ...overrides,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value) search.set(key, value);
    }
    const query = search.toString();
    return query ? `/products?${query}` : "/products";
  };

  const activeChips: { label: string; removeHref: string }[] = [];
  if (q) activeChips.push({ label: `جستجو: ${q}`, removeHref: buildHref({ q: null, page: null }) });
  const activeCategory = categories.find((c) => c.slug === category);
  if (activeCategory)
    activeChips.push({ label: activeCategory.title, removeHref: buildHref({ category: null, page: null }) });
  const activeBrand = brands.find((b) => b.slug === brand);
  if (activeBrand)
    activeChips.push({ label: activeBrand.title, removeHref: buildHref({ brand: null, page: null }) });
  if (flag)
    activeChips.push({ label: FLAG_LABELS[flag], removeHref: buildHref({ flag: null, page: null }) });

  const hasFilters = activeChips.length > 0 || sort !== "newest";

  const filtersCard = (
    <Card className="gap-4 py-4">
      <CardHeader className="flex-row items-center gap-2 px-4">
        <SlidersHorizontal className="size-4 text-primary" aria-hidden />
        <CardTitle className="text-base">فیلترها</CardTitle>
      </CardHeader>
      <CardContent className="max-h-[70dvh] space-y-5 overflow-y-auto px-4 blue-home-scrollbar">
        {activeChips.length > 0 ? (
          <div className="space-y-2">
            <p className="text-caption">فیلترهای فعال:</p>
            <div className="flex flex-wrap gap-2">
              {activeChips.map((chip) => (
                <Link
                  key={chip.label}
                  href={chip.removeHref}
                  aria-label={`حذف فیلتر ${chip.label}`}
                  className="flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground transition-colors hover:bg-brand-red-soft hover:text-brand-red"
                >
                  {chip.label}
                  <X className="size-3.5" aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <p className="rounded-lg bg-muted px-3 py-2 text-caption leading-6">
            فیلتری فعال نیست. برای یافتن سریع‌تر، دسته‌بندی یا برند مورد نظر را از فهرست زیر انتخاب کنید.
          </p>
        )}

        <div>
          <h3 className="mb-2 text-sm font-bold">دسته‌بندی‌ها</h3>
          <ul className="space-y-1">
            {categories.map((cat) => {
              const isActive = cat.slug === category;
              return (
                <li key={cat.slug}>
                  <Link
                    href={buildHref({
                      category: isActive ? null : cat.slug,
                      page: null,
                    })}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-accent font-bold text-accent-foreground"
                    )}
                  >
                    <span className="flex items-center gap-1">
                      {cat.title}
                      {isActive && <X className="size-3.5" aria-hidden />}
                    </span>
                  </Link>
                </li>
              );
            })}
            {categories.length === 0 && (
              <li className="text-caption">دسته‌بندی‌ای ثبت نشده است.</li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-bold">برندها</h3>
          <ul className="space-y-1">
            {brands.map((b) => {
              const isActive = b.slug === brand;
              return (
                <li key={b.slug}>
                  <Link
                    href={buildHref({
                      brand: isActive ? null : b.slug,
                      page: null,
                    })}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                      isActive && "bg-accent font-bold text-accent-foreground"
                    )}
                  >
                    <span className="flex items-center gap-1">
                      {b.title}
                      {isActive && <X className="size-3.5" aria-hidden />}
                    </span>
                  </Link>
                </li>
              );
            })}
            {brands.length === 0 && <li className="text-caption">برندی ثبت نشده است.</li>}
          </ul>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <header className="mb-6 space-y-3">
        <nav aria-label="مسیر صفحه" className="flex items-center gap-1 text-caption">
          <Link href="/" className="hover:text-primary">
            خانه
          </Link>
          <ChevronLeft className="size-3.5" aria-hidden />
          <span aria-current="page">محصولات</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-page-title">محصولات</h1>
            <p className="mt-1 text-helper">
              {result.total > 0
                ? `${toFaDigits(result.total)} محصول یافت شد`
                : "محصولی برای این فیلترها یافت نشد"}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside aria-label="فیلتر محصولات" className="space-y-4">
          <div className="hidden lg:block">{filtersCard}</div>
          <details className="lg:hidden">
            <summary className="flex cursor-pointer items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-bold">
              <SlidersHorizontal className="size-4 text-primary" aria-hidden />
              فیلترها
              {activeChips.length > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
                  {toFaDigits(activeChips.length)} فعال
                </span>
              )}
            </summary>
            <div className="mt-2">{filtersCard}</div>
          </details>
        </aside>

        <section aria-label="فهرست محصولات">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              {q ? (
                <span className="flex items-center gap-2">
                  <SearchX className="size-4 text-muted-foreground" aria-hidden />
                  نتایج جستجو برای «{q}»
                  <Link
                    href={buildHref({ q: null, page: null })}
                    aria-label="حذف عبارت جستجو"
                    className="grid size-5 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-brand-red-soft hover:text-brand-red"
                  >
                    <X className="size-3" aria-hidden />
                  </Link>
                </span>
              ) : (
                <span className="text-caption">همه محصولات فروشگاه</span>
              )}
              {hasFilters && (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/products">حذف فیلترها</Link>
                </Button>
              )}
            </div>
            <SortSelect
              current={sort}
              params={{
                ...(q ? { q } : {}),
                ...(category ? { category } : {}),
                ...(brand ? { brand } : {}),
                ...(flag ? { flag } : {}),
              }}
            />
          </div>

          {result.items.length > 0 ? (
            <>
              <ProductGrid products={result.items} />
              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                makeHref={(p) => buildHref({ page: p > 1 ? String(p) : null })}
              />
            </>
          ) : (
            <EmptyState
              title="محصولی یافت نشد"
              description="فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید."
              action={
                <Button variant="outline" asChild>
                  <Link href="/products">حذف فیلترها</Link>
                </Button>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
