import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { queryProducts } from "@/lib/products";
import { toFaDigits } from "@/lib/format";
import { BrandLogoTile } from "@/components/site/brand-directory";
import { ProductGrid } from "@/components/shop/product-card";
import { EmptyState } from "@/components/shop/empty-state";
import { Pagination } from "@/components/shop/pagination";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, createItemListJsonLd, serializeJsonLd } from "@/lib/seo";

const VALID_SORTS = ["newest", "oldest", "title", "popular"] as const;
type SortKey = (typeof VALID_SORTS)[number];

async function getBrand(slug: string) {
  return db.brand.findUnique({ where: { slug, isActive: true } });
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const page = Math.max(1, Number(sp.page) || 1);
  const hasSort = Boolean(sp.sort && sp.sort !== "newest");
  const brand = await getBrand(slug);
  if (!brand) return { title: "برند یافت نشد" };
  const title = `${brand.title} — محصولات با استعلام قیمت`;
  const description = (
    brand.description ||
    `مشاهده محصولات ${brand.title} در فروشگاه بلو هوم؛ استعلام قیمت تلفنی و پاسخ‌گویی سریع.`
  ).slice(0, 160);
  const canonical = hasSort ? `/brands/${brand.slug}` : `/brands/${brand.slug}${page > 1 ? `?page=${page}` : ""}`;
  const socialImage = brand.logo || "/brand/blue-home-logo-transparent.png";

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: `${title} | فروشگاه بلو هوم`,
      description,
      url: absoluteUrl(canonical),
      images: [{ url: socialImage, alt: `برند ${brand.title}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | فروشگاه بلو هوم`,
      description,
      images: [socialImage],
    },
    ...(hasSort ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BrandPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await getBrand(slug);

  if (!brand) notFound();

  const sort: SortKey = VALID_SORTS.includes(sp.sort as SortKey) ? (sp.sort as SortKey) : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await queryProducts({
    brandSlug: slug,
    sort,
    page,
  });

  const brandUrl = absoluteUrl(`/brands/${brand.slug}`);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${brandUrl}#collection`,
        url: brandUrl,
        name: `${brand.title} | محصولات برند در فروشگاه بلو هوم`,
        description:
          brand.description ||
          `مشاهده محصولات ${brand.title} در فروشگاه بلو هوم؛ استعلام قیمت تلفنی و پاسخ‌گویی سریع.`,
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
        { name: "برندها", url: absoluteUrl("/brands") },
        { name: brand.title, url: brandUrl },
      ]),
    ],
  };

  const makePageHref = (p: number) => {
    const search = new URLSearchParams();
    if (p > 1) search.set("page", String(p));
    if (sort !== "newest") search.set("sort", sort);
    const query = search.toString();
    return query ? `/brands/${slug}?${query}` : `/brands/${slug}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <nav aria-label="مسیر صفحه" className="mb-5 flex flex-wrap items-center gap-1 text-caption">
        <Link href="/" className="hover:text-primary">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/brands" className="hover:text-primary">
          برندها
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <span aria-current="page" className="font-medium text-foreground">
          {brand.title}
        </span>
      </nav>

      <header className="mb-8 overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-start sm:gap-6 sm:p-6">
          <BrandLogoTile
            title={brand.title}
            slug={brand.slug}
            logo={brand.logo}
            positionIndex={0}
            className="aspect-square w-40 shrink-0 text-6xl sm:w-44"
          />
          <div className="flex flex-1 flex-col justify-center gap-2 text-center sm:text-start">
            <h1 className="text-page-title">{brand.title}</h1>
            {brand.description && (
              <p className="max-w-2xl leading-8 text-muted-foreground">{brand.description}</p>
            )}
            <p className="text-sm font-bold text-primary">
              {toFaDigits(result.total)} محصول فعال از این برند
            </p>
          </div>
        </div>
      </header>

      <section aria-label={`محصولات برند ${brand.title}`}>
        {result.items.length > 0 ? (
          <>
            <ProductGrid products={result.items} />
            <Pagination page={result.page} totalPages={result.totalPages} makeHref={makePageHref} />
          </>
        ) : (
          <EmptyState
            title="هنوز محصولی از این برند ثبت نشده است"
            description="محصولات این برند به‌زودی اضافه می‌شوند؛ می‌توانید سایر برندها را ببینید."
            action={
              <Link
                href="/products"
                className="rounded-lg border bg-background px-4 py-2 text-sm font-bold transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                مشاهده همه محصولات
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}
