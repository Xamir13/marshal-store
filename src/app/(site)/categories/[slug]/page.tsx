import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { createElement } from "react";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { toCardData } from "@/lib/products";
import { toFaDigits } from "@/lib/format";
import { getCategoryIcon, getCategoryTileClasses } from "@/components/site/category-icons";
import { ProductGrid } from "@/components/shop/product-card";
import { EmptyState } from "@/components/shop/empty-state";
import { Pagination } from "@/components/shop/pagination";
import { cn } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, createItemListJsonLd, serializeJsonLd } from "@/lib/seo";

const VALID_SORTS = ["newest", "oldest", "title", "popular"] as const;
type SortKey = (typeof VALID_SORTS)[number];

async function getCategory(slug: string) {
  return db.category.findUnique({
    where: { slug, isActive: true },
    include: {
      parent: { select: { slug: true, title: true } },
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      },
    },
  });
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
  const category = await getCategory(slug);
  if (!category) return { title: "دسته‌بندی یافت نشد" };
  const title = `${category.title} — خرید با استعلام قیمت`;
  const description = (
    category.description ||
    `مشاهده و مقایسه انواع ${category.title} در فروشگاه بلو هوم؛ استعلام قیمت تلفنی و پاسخ‌گویی سریع.`
  ).slice(0, 160);
  const canonical = hasSort ? `/categories/${category.slug}` : `/categories/${category.slug}${page > 1 ? `?page=${page}` : ""}`;
  const socialImage = category.image || "/brand/blue-home-logo-transparent.png";

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: `${title} | فروشگاه بلو هوم`,
      description,
      url: absoluteUrl(canonical),
      images: [{ url: socialImage, alt: category.title }],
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

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string; sort?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await getCategory(slug);

  if (!category) notFound();

  const sort: SortKey = VALID_SORTS.includes(sp.sort as SortKey) ? (sp.sort as SortKey) : "newest";
  const page = Math.max(1, Number(sp.page) || 1);
  const pageSize = 12;

  // A group category shows the products of all its active descendant categories.
  const descendantSlugs = [category.slug, ...category.children.map((child) => child.slug)];
  const where = {
    isActive: true,
    category: { slug: { in: descendantSlugs }, isActive: true },
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "popular"
      ? [{ isPopular: "desc" }, { createdAt: "desc" }]
      : sort === "oldest"
        ? [{ createdAt: "asc" }]
        : sort === "title"
          ? [{ title: "asc" }]
          : [{ createdAt: "desc" }];

  const [total, products] = await Promise.all([
    db.product.count({ where }),
    db.product.findMany({
      where,
      include: {
        brand: { select: { title: true, slug: true } },
        category: { select: { title: true, slug: true } },
      },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const items = products.map((product) => toCardData(product));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const categoryUrl = absoluteUrl(`/categories/${category.slug}`);
  const categoryDescription =
    category.description ||
    `مشاهده و مقایسه انواع ${category.title} در فروشگاه بلو هوم؛ استعلام قیمت تلفنی و پاسخ‌گویی سریع.`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${categoryUrl}#collection`,
        url: categoryUrl,
        name: `${category.title} | فروشگاه بلو هوم`,
        description: categoryDescription,
        inLanguage: "fa-IR",
        mainEntity: createItemListJsonLd(
          items.map((item) => ({
            name: item.title,
            url: absoluteUrl(`/products/${item.slug}`),
            type: "Product" as const,
          }))
        ),
      },
      createBreadcrumbListJsonLd([
        { name: "خانه", url: absoluteUrl("/") },
        { name: "دسته‌بندی‌ها", url: absoluteUrl("/categories") },
        ...(category.parent
          ? [{ name: category.parent.title, url: absoluteUrl(`/categories/${category.parent.slug}`) }]
          : []),
        { name: category.title, url: categoryUrl },
      ]),
    ],
  };

  const makePageHref = (p: number) => {
    const search = new URLSearchParams();
    if (p > 1) search.set("page", String(p));
    if (sort !== "newest") search.set("sort", sort);
    const query = search.toString();
    return query ? `/categories/${slug}?${query}` : `/categories/${slug}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <nav aria-label="مسیر صفحه" className="mb-5 flex flex-wrap items-center gap-1 text-caption">
        <Link href="/" className="hover:text-primary">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/categories" className="hover:text-primary">
          دسته‌بندی‌ها
        </Link>
        {category.parent && (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <Link href={`/categories/${category.parent.slug}`} className="hover:text-primary">
              {category.parent.title}
            </Link>
          </>
        )}
        <ChevronLeft className="size-3.5" aria-hidden />
        <span aria-current="page" className="font-medium text-foreground">
          {category.title}
        </span>
      </nav>

      <header className="mb-8 overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-col sm:flex-row">
          <div className="relative aspect-[4/3] w-full bg-muted sm:aspect-auto sm:w-56 sm:shrink-0">
            {category.image ? (
              <Image
                src={category.image}
                alt={category.title}
                fill
                sizes="(max-width: 640px) 100vw, 224px"
                className="object-cover"
               unoptimized />
            ) : (
              <span className="grid size-full place-items-center bg-brand-blue-soft/60">
                <span className="grid size-16 place-items-center rounded-2xl bg-brand-blue-soft text-brand-blue">
                  {createElement(getCategoryIcon(category.icon), {
                    className: "size-8",
                    "aria-hidden": true,
                  })}
                </span>
              </span>
            )}
          </div>
          <div className="flex flex-1 flex-col justify-center gap-2 p-5 sm:p-6">
            <h1 className="text-page-title">{category.title}</h1>
            {category.description && (
              <p className="max-w-2xl leading-8 text-muted-foreground">{category.description}</p>
            )}
            <p className="text-sm font-bold text-primary">
              {toFaDigits(total)} محصول فعال در این دسته‌بندی
            </p>
          </div>
        </div>
      </header>

      {/* Subcategory chips */}
      {category.children.length > 0 && (
        <nav aria-label="زیردسته‌ها" className="mb-8">
          <h2 className="mb-3 text-sm font-bold text-muted-foreground">زیردسته‌ها</h2>
          <ul className="flex flex-wrap gap-2">
            {category.children.map((child, index) => {
              const ChildIcon = getCategoryIcon(child.icon);
              return (
                <li key={child.id}>
                  <Link
                    href={`/categories/${child.slug}`}
                    className="group flex items-center gap-2 rounded-full border bg-card py-2 pe-4 ps-2.5 text-sm font-bold shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-sm"
                    aria-label={`مشاهده محصولات دسته ${child.title}`}
                  >
                    <span
                      className={cn(
                        "grid size-7 place-items-center rounded-full",
                        getCategoryTileClasses(index)
                      )}
                    >
                      <ChildIcon className="size-3.5" aria-hidden />
                    </span>
                    {child.title}
                    <span className="text-caption font-normal text-muted-foreground">
                      {toFaDigits(child._count.products)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <section aria-label={`محصولات دسته ${category.title}`}>
        {items.length > 0 ? (
          <>
            <ProductGrid products={items} />
            <Pagination page={page} totalPages={totalPages} makeHref={makePageHref} />
          </>
        ) : (
          <EmptyState
            title="هنوز محصولی در این دسته‌بندی ثبت نشده است"
            description="محصولات این دسته‌بندی به‌زودی اضافه می‌شوند؛ می‌توانید سایر دسته‌ها را ببینید."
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
