
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, PhoneCall } from "lucide-react";
import { db } from "@/lib/db";
import { parseSpecs, parseFeatures, toCardData } from "@/lib/products";
import { AVAILABILITY, type ProductDetailData } from "@/lib/types";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductImage } from "@/components/shop/product-image";
import { PriceCall, ProductGrid } from "@/components/shop/product-card";
import { SectionHeading } from "@/components/shop/section-heading";
import { AddToCartButton } from "@/components/shop/add-to-cart-button";
import { FavoriteButton } from "@/components/shop/favorite-button";
import { BidiText, LtrCode } from "@/components/shop/bidi-text";
import { ComparisonSection } from "@/components/shop/comparison-section";
import { ContactDialog } from "@/components/site/floating-contact";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, serializeJsonLd } from "@/lib/seo";

async function getProduct(slug: string) {
  return db.product.findUnique({
    where: { slug },
    include: {
      brand: { select: { id: true, title: true, slug: true } },
      category: { select: { id: true, title: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { url: true } },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await db.product.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      shortDescription: true,
      description: true,
      mainImage: true,
      isActive: true,
    },
  });
  if (!product || !product.isActive) {
    return { title: "محصول یافت نشد", robots: { index: false, follow: true } };
  }

  const description = (
    product.shortDescription ||
    product.description?.replace(/\s+/g, " ").slice(0, 155) ||
    `مشاهده مشخصات و تصاویر ${product.title} در فروشگاه بلو هوم؛ برای استعلام قیمت و موجودی تماس بگیرید.`
  ).slice(0, 160);
  const canonical = `/products/${product.slug}`;
  const socialImage = product.mainImage || "/brand/blue-home-logo-transparent.png";

  return {
    title: product.title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title: `${product.title} | فروشگاه بلو هوم`,
      description,
      url: absoluteUrl(canonical),
      images: [{ url: socialImage, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | فروشگاه بلو هوم`,
      description,
      images: [socialImage],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product || !product.isActive) notFound();

  const imageUrls = product.images.map((img) => img.url);
  const images =
    product.mainImage && imageUrls[0] !== product.mainImage
      ? [product.mainImage, ...imageUrls]
      : imageUrls;

  const detail: ProductDetailData = {
    id: product.id,
    slug: product.slug,
    title: product.title,
    shortDescription: product.shortDescription,
    mainImage: product.mainImage,
    availability: product.availability,
    discountLabel: product.discountLabel,
    brandTitle: product.brand?.title ?? null,
    brandSlug: product.brand?.slug ?? null,
    categoryTitle: product.category?.title ?? null,
    categorySlug: product.category?.slug ?? null,
    flags: {
      isFeatured: product.isFeatured,
      isBestSeller: product.isBestSeller,
      isDailyDeal: product.isDailyDeal,
      isSpecialOffer: product.isSpecialOffer,
      isNewArrival: product.isNewArrival,
      isPopular: product.isPopular,
    },
    description: product.description,
    specs: parseSpecs(product.specs),
    features: parseFeatures(product.features),
    images,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    brandId: product.brandId,
    categoryId: product.categoryId,
  };

  const availability = AVAILABILITY[detail.availability] ?? AVAILABILITY.IN_STOCK;
  const outOfStock = detail.availability === "OUT_OF_STOCK";

  // Blank lines separate paragraphs; single line breaks are preserved inside
  // each paragraph via whitespace-pre-line (important for Persian copy).
  const descriptionParagraphs = (detail.description ?? "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const related = detail.categoryId
    ? await db.product.findMany({
        where: {
          categoryId: detail.categoryId,
          isActive: true,
          id: { not: product.id },
        },
        include: {
          brand: { select: { title: true, slug: true } },
          category: { select: { title: true, slug: true } },
        },
        take: 4,
      })
    : [];

  const relatedProducts = related.map(toCardData);

  const productUrl = absoluteUrl(`/products/${detail.slug}`);
  const productJsonLd = {
    "@type": "Product",
    "@id": `${productUrl}#product`,
    url: productUrl,
    name: detail.title,
    model: product.model || undefined,
    description: detail.shortDescription || detail.description || undefined,
    image:
      images.length > 0
        ? images.map((image) =>
            image.startsWith("http") ? image : absoluteUrl(image)
          )
        : undefined,
    brand: detail.brandTitle ? { "@type": "Brand", name: detail.brandTitle } : undefined,
    category: detail.categoryTitle || undefined,
    additionalProperty:
      detail.specs.length > 0
        ? detail.specs.map((spec) => ({
            "@type": "PropertyValue",
            name: spec.key,
            value: spec.value,
          }))
        : undefined,
    // The store confirms prices by phone; do not publish fabricated Offer/price data.
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      productJsonLd,
      createBreadcrumbListJsonLd([
        { name: "خانه", url: absoluteUrl("/") },
        { name: "محصولات", url: absoluteUrl("/products") },
        ...(detail.categorySlug && detail.categoryTitle
          ? [{ name: detail.categoryTitle, url: absoluteUrl(`/categories/${detail.categorySlug}`) }]
          : []),
        { name: detail.title, url: productUrl },
      ]),
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <nav
        aria-label="مسیر صفحه"
        className="mb-5 flex flex-wrap items-center gap-1 text-caption"
      >
        <Link href="/" className="hover:text-primary">
          خانه
        </Link>
        <ChevronLeft className="size-3.5" aria-hidden />
        <Link href="/products" className="hover:text-primary">
          محصولات
        </Link>
        {detail.categorySlug && detail.categoryTitle && (
          <>
            <ChevronLeft className="size-3.5" aria-hidden />
            <Link
              href={`/categories/${detail.categorySlug}`}
              className="hover:text-primary"
            >
              {detail.categoryTitle}
            </Link>
          </>
        )}
        <ChevronLeft className="size-3.5" aria-hidden />
        <span
          aria-current="page"
          className="line-clamp-1 font-medium text-foreground"
        >
          {detail.title}
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <ProductGallery images={detail.images} title={detail.title} />
        </div>

        <div className="order-1 space-y-4 lg:order-2">
          {detail.brandTitle && detail.brandSlug && (
            <p className="text-caption">
              برند:
              <Link
                href={`/brands/${detail.brandSlug}`}
                className="ms-1 font-bold text-primary hover:underline"
              >
                {detail.brandTitle}
              </Link>
            </p>
          )}

          <h1 className="text-page-title text-start">{detail.title}</h1>

          {product.model && (
            <p className="text-caption">
              مدل:
              <LtrCode value={product.model} className="ms-1 text-foreground" />
            </p>
          )}

          {detail.shortDescription && (
            <p className="text-start leading-8 text-muted-foreground">
              <BidiText text={detail.shortDescription} />
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <p
              className={cn(
                "flex items-center gap-1.5 text-sm font-medium",
                availability.className
              )}
            >
              <span
                className={cn(
                  "size-2 rounded-full",
                  detail.availability === "IN_STOCK"
                    ? "bg-emerald-500"
                    : "bg-muted-foreground/50"
                )}
                aria-hidden
              />
              {availability.label}
            </p>

            {detail.discountLabel && (
              <Badge className="bg-brand-red text-white hover:bg-brand-red">
                {detail.discountLabel}
              </Badge>
            )}
          </div>

          <PriceCall />

          <div className="flex flex-wrap items-center gap-3">
            <AddToCartButton
              productId={detail.id}
              disabled={outOfStock}
              size="lg"
              label="افزودن به سبد خرید"
              className="flex-1 sm:flex-none sm:px-8"
            />
            <FavoriteButton productId={detail.id} showLabel />
            <ContactDialog
              trigger={
                <Button variant="outline" size="lg">
                  <PhoneCall className="size-4" aria-hidden />
                  تماس با فروشنده
                </Button>
              }
              initialProduct={{ id: detail.id, title: detail.title }}
            />
          </div>

          <p className="rounded-xl bg-muted px-4 py-3 text-helper text-start leading-7">
            برای استعلام قیمت روز، گارانتی و شرایط خرید با فروشگاه تماس
            بگیرید؛ کارشناسان بلو هوم راهنمای انتخاب مناسب را به شما ارائه
            می‌دهند.
          </p>
        </div>
      </div>

      <Card className="mt-10">
        <CardContent className="px-4 sm:px-6">
          <Tabs defaultValue="specs" dir="rtl">
            <TabsList
              dir="rtl"
              aria-label="بخش‌های اطلاعات محصول"
              className="grid h-auto w-full grid-cols-2 gap-2 rounded-2xl border border-border/70 bg-muted/70 p-2 shadow-sm sm:grid-cols-4"
            >
              <TabsTrigger
                value="specs"
                className="h-11 w-full rounded-xl border border-transparent px-3 text-sm font-semibold text-muted-foreground transition-all focus-visible:ring-2 focus-visible:ring-primary/30 data-[state=active]:border-primary/20 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/10"
              >
                مشخصات فنی
              </TabsTrigger>
              <TabsTrigger
                value="description"
                className="h-11 w-full rounded-xl border border-transparent px-3 text-sm font-semibold text-muted-foreground transition-all focus-visible:ring-2 focus-visible:ring-primary/30 data-[state=active]:border-primary/20 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/10"
              >
                توضیحات
              </TabsTrigger>
              <TabsTrigger
                value="features"
                className="h-11 w-full rounded-xl border border-transparent px-3 text-sm font-semibold text-muted-foreground transition-all focus-visible:ring-2 focus-visible:ring-primary/30 data-[state=active]:border-primary/20 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/10"
              >
                امکانات
              </TabsTrigger>
              <TabsTrigger
                value="compare"
                className="h-11 w-full rounded-xl border border-transparent px-3 text-sm font-semibold text-muted-foreground transition-all focus-visible:ring-2 focus-visible:ring-primary/30 data-[state=active]:border-primary/20 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-md data-[state=active]:ring-1 data-[state=active]:ring-primary/10"
              >
                مقایسه
              </TabsTrigger>
            </TabsList>

            <TabsContent value="specs" className="mt-4">
              {detail.specs.length > 0 ? (
                <>
                  {/* Mobile: each specification row is a collapsible section */}
                  <div className="md:hidden" dir="rtl">
                    <Accordion
                      type="single"
                      collapsible
                      className="rounded-lg border px-4"
                    >
                      {detail.specs.map((row, index) => (
                        <AccordionItem
                          key={`${row.key}-${index}`}
                          value={`spec-${index}`}
                          className="border-b last:border-b-0"
                        >
                          <AccordionTrigger className="gap-2 py-3.5 text-start text-sm font-bold hover:no-underline [&[data-state=open]>svg]:text-primary">
                            {row.key}
                          </AccordionTrigger>
                          <AccordionContent className="pb-4 pt-0">
                            <p className="rounded-md bg-muted/70 px-3 py-2.5 text-start text-sm leading-7 text-muted-foreground break-words">
                              <BidiText text={row.value} />
                            </p>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                    <p className="mt-2 text-caption">
                      برای مشاهده مقدار هر ویژگی، روی عنوان آن بزنید.
                    </p>
                  </div>

                  {/* Desktop: full RTL table (label column on the right) */}
                  <div className="hidden md:block" dir="rtl">
                    <Table>
                      <TableBody>
                        {detail.specs.map((row, index) => (
                          <TableRow
                            key={`${row.key}-${index}`}
                            className={cn(index % 2 === 1 && "bg-muted/60")}
                          >
                            <TableCell className="w-1/3 whitespace-normal align-top text-start font-bold border-e">
                              {row.key}
                            </TableCell>
                            <TableCell className="whitespace-normal align-top text-start leading-7 text-muted-foreground">
                              <BidiText text={row.value} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              ) : (
                <p className="rounded-lg bg-muted px-4 py-6 text-center text-helper">
                  مشخصات ثبت نشده است
                </p>
              )}
            </TabsContent>

            <TabsContent value="description" className="mt-4">
              {descriptionParagraphs.length > 0 ? (
                <div
                  className="space-y-4 text-start leading-8 text-foreground/90"
                  dir="rtl"
                >
                  {descriptionParagraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">
                      <BidiText text={paragraph} />
                    </p>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-muted px-4 py-6 text-center text-helper">
                  توضیحاتی برای این محصول ثبت نشده است.
                </p>
              )}
            </TabsContent>

            <TabsContent value="features" className="mt-4">
              {detail.features.length > 0 ? (
                <ul className="grid gap-3 sm:grid-cols-2" dir="rtl">
                  {detail.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2.5 text-sm leading-7"
                    >
                      <Check
                        className="mt-1 size-4 shrink-0 text-emerald-600"
                        aria-hidden
                      />
                      <span className="min-w-0 text-start break-words">
                        <BidiText text={feature} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-lg bg-muted px-4 py-6 text-center text-helper">
                  امکاناتی برای این محصول ثبت نشده است.
                </p>
              )}
            </TabsContent>

            <TabsContent value="compare" className="mt-4">
              {detail.categorySlug ? (
                <ComparisonSection
                  embedded
                  product={{
                    slug: detail.slug,
                    title: detail.title,
                    model: product.model,
                    brandTitle: detail.brandTitle,
                    specs: detail.specs,
                    features: detail.features,
                    availability: detail.availability,
                    mainImage: detail.mainImage,
                  }}
                  categorySlug={detail.categorySlug}
                  categoryTitle={detail.categoryTitle}
                />
              ) : (
                <p className="rounded-lg bg-muted px-4 py-6 text-center text-helper">
                  برای مقایسه، دسته‌بندی محصول باید مشخص باشد.
                </p>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {relatedProducts.length > 0 && (
        <section aria-label="محصولات مرتبط" className="mt-12">
          <SectionHeading
            title="محصولات مرتبط"
            subtitle={
              detail.categoryTitle
                ? `سایر کالاهای دسته ${detail.categoryTitle}`
                : undefined
            }
          />
          <ProductGrid products={relatedProducts} />
        </section>
      )}

      {detail.categorySlug && (
        <div className="mt-10 rounded-xl bg-brand-blue-soft p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative hidden size-24 overflow-hidden rounded-xl border bg-white sm:block">
              <ProductImage
                src={detail.mainImage}
                alt={detail.title}
                sizes="96px"
                compact
                fillContainer
              />
            </div>
            <p className="flex-1 text-start text-sm leading-7 text-accent-foreground">
              سایر محصولات دسته‌بندی {detail.categoryTitle} را ببینید یا
              برای دریافت مشاوره خرید با کارشناسان فروشگاه تماس بگیرید.
            </p>
            <Button
              asChild
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Link
                href={`/categories/${detail.categorySlug}`}
                aria-label={`مشاهده دسته‌بندی ${detail.categoryTitle}`}
              >
                مشاهده دسته‌بندی
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
