import type { Metadata } from "next";
import Link from "next/link";
import { BookOpenCheck, SearchX, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { toFaDigits } from "@/lib/format";
import { EmptyState } from "@/components/shop/empty-state";
import { Pagination } from "@/components/shop/pagination";
import { Button } from "@/components/ui/button";
import {
  GuideCard,
  FeaturedGuideCard,
  GuideFilterBar,
} from "@/components/site/guide-card";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, createItemListJsonLd, serializeJsonLd } from "@/lib/seo";

const PAGE_SIZE = 12;

/** Controlled category set for guides (matches seeded content). */
export const GUIDE_CATEGORIES = [
  "یخچال و فریزر",
  "شست‌وشو و نظافت",
  "آشپزخانه",
  "صوتی‌تصویری",
  "تهویه و سرمایش",
  "نظافت خانه",
  "لوازم شخصی",
  "نکات عمومی خرید",
] as const;

type Params = { q?: string; cat?: string; page?: string };

function parseParams(sp: Params) {
  const q = sp.q?.trim() || "";
  const cat = GUIDE_CATEGORIES.includes(sp.cat as (typeof GUIDE_CATEGORIES)[number])
    ? (sp.cat as string)
    : "";
  const page = Math.max(1, Number(sp.page) || 1);
  return { q, cat, page };
}

function buildHref(q: string, cat: string, page: number): string {
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (cat) search.set("cat", cat);
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/buying-guide?${query}` : "/buying-guide";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Params>;
}): Promise<Metadata> {
  const { q, cat, page } = parseParams(await searchParams);
  let title = "راهنمای خرید";
  let description =
    "مقالات و راهنماهای کاربردی برای انتخاب لوازم خانگی؛ از یخچال و لباسشویی تا کولر و تلویزیون، پیش از خرید بخوانید.";
  if (cat) {
    title = `راهنمای خرید ${cat}`;
    description = `راهنماهای خرید دسته ${cat}؛ نکات کاربردی پیش از انتخاب و خرید.`;
  }
  if (q) {
    title = `جستجوی «${q}» در راهنمای خرید`;
    description = `نتایج جستجوی «${q}» میان راهنماهای خرید لوازم خانگی.`;
  }
  const hasRefinements = Boolean(q || cat);
  const canonical = `/buying-guide${!hasRefinements && page > 1 ? `?page=${page}` : ""}`;
  return {
    title,
    description,
    alternates: { canonical },
    ...(hasRefinements ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function BuyingGuidePage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { q, cat, page } = parseParams(await searchParams);
  const showFeatured = !q && !cat && page === 1;

  const where = {
    isActive: true,
    ...(cat ? { category: cat } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { excerpt: { contains: q } },
            { keywords: { contains: q } },
            { content: { contains: q } },
          ],
        }
      : {}),
  };

  const [featured, total, guides] = await Promise.all([
    showFeatured
      ? db.buyingGuide.findMany({
          where: { isActive: true, isFeatured: true },
          orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
          take: 4,
        })
      : Promise.resolve([]),
    db.buyingGuide.count({ where }),
    db.buyingGuide.findMany({
      where,
      orderBy: [{ publishedAt: "desc" }, { sortOrder: "asc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const makeHref = (nextPage: number) => buildHref(q, cat, nextPage);

  const resultSummary = [
    toFaDigits(total),
    "راهنما",
    cat ? `در دسته «${cat}»` : null,
    q ? `برای «${q}»` : null,
  ]
    .filter(Boolean)
    .join(" ");

  const guideListUrl = absoluteUrl("/buying-guide");
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${guideListUrl}#collection`,
        url: guideListUrl,
        name: "راهنمای خرید لوازم خانگی | فروشگاه بلو هوم",
        description:
          "مقالات و راهنماهای کاربردی برای انتخاب لوازم خانگی و کالاهای الکترونیکی؛ نکات مهم پیش از خرید را بخوانید.",
        inLanguage: "fa-IR",
        mainEntity: createItemListJsonLd(
          guides.map((guide) => ({
            name: guide.title,
            url: absoluteUrl(`/buying-guide/${guide.slug}`),
            type: "Article" as const,
          }))
        ),
      },
      createBreadcrumbListJsonLd([
        { name: "خانه", url: absoluteUrl("/") },
        { name: "راهنمای خرید", url: guideListUrl },
      ]),
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <header className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5 sm:p-6">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary shadow-sm">
          <BookOpenCheck className="size-7" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-page-title">راهنمای خرید</h1>
          <p className="mt-1 text-helper">
            مقالات و نکات کاربردی برای انتخاب درست لوازم خانگی؛ از ظرفیت و انرژی تا
            نگهداری و نصب. پیش از خرید، راهنمای مرتبط را بخوانید و برای استعلام قیمت و
            موجودی با فروشگاه تماس بگیرید.
          </p>
        </div>
        <span className="rounded-full bg-muted px-4 py-1.5 text-caption font-medium text-muted-foreground">
          {toFaDigits(total)} مقاله
        </span>
      </header>

      <GuideFilterBar categories={[...GUIDE_CATEGORIES]} q={q} cat={cat} />

      {showFeatured && featured.length > 0 ? (
        <section aria-labelledby="featured-guides-heading" className="mt-8">
          <h2
            id="featured-guides-heading"
            className="mb-4 flex items-center gap-2 text-section-title"
          >
            <Sparkles className="size-5 text-primary" aria-hidden />
            راهنماهای منتخب
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {featured.map((guide) => (
              <FeaturedGuideCard key={guide.id} guide={guide} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-label="فهرست راهنماهای خرید" className="mt-8">
        {guides.length > 0 ? (
          <>
            <p className="mb-4 text-caption text-muted-foreground">{resultSummary}</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {guides.map((guide) => (
                <GuideCard key={guide.id} guide={guide} />
              ))}
            </div>
            <Pagination page={page} totalPages={totalPages} makeHref={makeHref} />
          </>
        ) : (
          <div className="mt-6">
            <EmptyState
              title="راهنمایی با این مشخصات پیدا نشد"
              description="عبارت دیگری را جستجو کنید یا فیلتر دسته‌بندی را بردارید."
              action={
                <Button asChild variant="outline">
                  <Link href="/buying-guide">نمایش همه راهنماها</Link>
                </Button>
              }
            />
            <div className="mt-4 flex items-center justify-center gap-2 text-caption text-muted-foreground">
              <SearchX className="size-4" aria-hidden />
              اگر راهنمای مورد نیازتان موجود نیست، از طریق صفحه تماس با ما درخواست دهید.
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
