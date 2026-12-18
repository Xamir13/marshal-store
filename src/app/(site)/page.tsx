import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { queryProducts } from "@/lib/products";
import { getQuickLinks } from "@/lib/settings";
import { absoluteUrl } from "@/lib/site-url";
import { serializeJsonLd } from "@/lib/seo";
import { HeroSlider } from "@/components/site/hero-slider";
import { StoryCircle } from "@/components/site/story-circle";
import { QuickLinksSection } from "@/components/site/quick-links";
import { VideoGallery } from "@/components/site/video-gallery";
import { StoreAdvantages } from "@/components/site/store-advantages";
import { getCategoryIcon, getCategoryTileClasses } from "@/components/site/category-icons";
import { ProductGrid } from "@/components/shop/product-card";
import { SectionHeading } from "@/components/shop/section-heading";
import { EmptyState } from "@/components/shop/empty-state";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "خرید لوازم خانگی و الکترونیکی",
  description:
    "محصولات لوازم خانگی و الکترونیکی بلو هوم را بررسی کنید، دسته‌بندی‌ها و راهنمای خرید را ببینید و قیمت و موجودی را تلفنی استعلام بگیرید.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: "فروشگاه بلو هوم | لوازم خانگی و الکترونیکی",
    description:
      "مشاهده محصولات لوازم خانگی و الکترونیکی و راهنمای خرید در فروشگاه بلو هوم؛ استعلام قیمت و موجودی تلفنی.",
    url: "/",
    images: [
      {
        url: "/brand/blue-home-logo-transparent.png",
        width: 1200,
        height: 630,
        alt: "فروشگاه بلو هوم",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "فروشگاه بلو هوم | لوازم خانگی و الکترونیکی",
    description: "بررسی محصولات و راهنمای خرید؛ استعلام قیمت و موجودی از فروشگاه بلو هوم.",
    images: ["/brand/blue-home-logo-transparent.png"],
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": absoluteUrl("/#website"),
  url: absoluteUrl("/"),
  name: "فروشگاه بلو هوم",
  publisher: { "@id": absoluteUrl("/#organization") },
  inLanguage: "fa-IR",
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${absoluteUrl("/products?q=")}{search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
};

export default async function HomePage() {
  const now = new Date();
  const [stories, banners, quickLinks, videos] = await Promise.all([
    db.story.findMany({
      where: { isActive: true, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      orderBy: { sortOrder: "asc" },
      take: 12,
    }),
    db.banner.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    getQuickLinks(),
    db.video.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 6 }),
  ]);

  const [featured, categoryGroups] = await Promise.all([
    queryProducts({ flag: "featured", pageSize: 8 }),
    db.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          include: { _count: { select: { products: { where: { isActive: true } } } } },
        },
        _count: { select: { products: { where: { isActive: true } } } },
      },
    }),
  ]);

  // Fallback: show newest products when nothing is marked featured yet.
  const featuredProducts =
    featured.items.length > 0 ? featured.items : (await queryProducts({ pageSize: 8 })).items;

  const storyData = stories.map((s) => ({
    id: s.id,
    title: s.title,
    mediaUrl: s.mediaUrl,
    mediaType: (s.mediaType === "VIDEO" ? "VIDEO" : "IMAGE") as "IMAGE" | "VIDEO",
    coverImage: s.coverImage,
  }));

  const bannerData = banners.map((b) => ({
    id: b.id,
    title: b.title,
    subtitle: b.subtitle,
    description: b.description,
    imageUrl: b.imageUrl,
    mobileImageUrl: b.mobileImageUrl,
    linkUrl: b.linkUrl,
    buttonText: b.buttonText,
  }));

  const videoData = videos.map((v) => ({
    id: v.id,
    title: v.title,
    description: v.description,
    videoUrl: v.videoUrl,
    thumbnailUrl: v.thumbnailUrl,
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(websiteJsonLd),
        }}
      />
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:space-y-14 sm:py-10">
        {/* Section 2: Circular Stories */}
        {storyData.length > 0 && (
          <section aria-label="استوری‌های فروشگاه">
            <StoryCircle stories={storyData} />
          </section>
        )}

        {/* Section 3: Large Hero Sliders */}
        <section aria-label="بنرهای ویژه">
          <HeroSlider banners={bannerData} />
        </section>

        {/* Section 4: Quick Access Buttons (right after hero, before products) */}
        <section aria-label="دسترسی سریع">
          <QuickLinksSection links={quickLinks} />
        </section>

        {/* Section 5: Featured Products */}
        <section aria-label="محصولات منتخب">
          <SectionHeading
            title="محصولات منتخب"
            subtitle="انتخاب فروشگاه بلو هوم برای شما"
            href="/products"
          />
          {featuredProducts.length > 0 ? (
            <>
              <ProductGrid products={featuredProducts} />
              <div className="mt-6 text-center">
                <Button size="lg" variant="outline" className="rounded-full px-8" asChild>
                  <Link href="/products">
                    مشاهده همه محصولات
                    <ChevronLeft className="size-4" aria-hidden />
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <EmptyState
              title="هنوز محصولی ثبت نشده است"
              description="محصولات فروشگاه به‌زودی از پنل مدیریت اضافه می‌شوند."
            />
          )}
        </section>

        {/* Section 6: Product Categories */}
        <section aria-label="دسته‌بندی محصولات" className="rounded-2xl bg-muted/60 p-4 sm:p-6">
          <SectionHeading
            title="خرید بر اساس دسته‌بندی"
            subtitle="کالای مورد نیازتان را سریع پیدا کنید"
            href="/categories"
          />
          {categoryGroups.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {categoryGroups.map((group, index) => {
                const GroupIcon = getCategoryIcon(group.icon);
                const visibleChildren = group.children.slice(0, 4);
                const hiddenCount = Math.max(0, group.children.length - visibleChildren.length);
                return (
                  <Link
                    key={group.id}
                    href={`/categories/${group.slug}`}
                    className="group flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                    aria-label={`مشاهده محصولات دسته ${group.title}`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid size-11 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                          getCategoryTileClasses(index)
                        )}
                      >
                        <GroupIcon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold group-hover:text-primary sm:text-base">
                          {group.title}
                        </span>
                        <span className="text-caption text-muted-foreground">
                          {toFaDigits(group._count.products)} محصول فعال
                        </span>
                      </span>
                    </div>
                    {visibleChildren.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {visibleChildren.map((child) => (
                          <span
                            key={child.id}
                            className="rounded-full border bg-background px-2.5 py-1 text-caption text-muted-foreground"
                          >
                            {child.title}
                          </span>
                        ))}
                        {hiddenCount > 0 && (
                          <span className="rounded-full bg-brand-blue-soft px-2.5 py-1 text-caption font-bold text-brand-blue">
                            +{toFaDigits(hiddenCount)}
                          </span>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="دسته‌بندی‌ای ثبت نشده است"
              description="دسته‌بندی‌های فروشگاه از پنل مدیریت اضافه می‌شوند."
            />
          )}
        </section>

        {/* Section 7: Video Gallery */}
        {videoData.length > 0 && (
          <section aria-label="ویدیوهای فروشگاه">
            <SectionHeading
              title="گالری ویدیو"
              subtitle="معرفی محصولات و راهنماهای تصویری"
            />
            <VideoGallery videos={videoData} />
          </section>
        )}

        {/* Section 8: Store Advantages */}
        <section aria-label="مزایای فروشگاه" className="rounded-2xl bg-muted/60 p-4 sm:p-6">
          <SectionHeading title="چرا فروشگاه بلو هوم؟" />
          <StoreAdvantages />
        </section>
      </div>
    </>
  );
}
