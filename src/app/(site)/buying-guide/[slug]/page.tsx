import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ChevronLeft, Clock, Hash, PhoneCall, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { faDate, toFaDigits } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GuideCard, type GuideSummary } from "@/components/site/guide-card";
import { absoluteUrl } from "@/lib/site-url";
import { createBreadcrumbListJsonLd, serializeJsonLd } from "@/lib/seo";

/** Splits raw content into renderable blocks (headings, lists, paragraphs). */
type Block =
  | { kind: "h2"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: { num: string; text: string }[] }
  | { kind: "p"; text: string };

const FA_MARKER = "۱۲۳۴۵۶۷۸۹۰";

function parseLines(lines: string[]): Block {
  if (lines.every((l) => l.startsWith("• "))) {
    return { kind: "ul", items: lines.map((l) => l.slice(2).trim()) };
  }
  const olMatches = lines.map((l) => l.match(/^([۰-۹0-9]+)[.)]\s*(.*)$/));
  if (olMatches.every(Boolean)) {
    return {
      kind: "ol",
      items: olMatches.map((m) => ({ num: m![1], text: m![2].trim() })),
    };
  }
  return { kind: "p", text: lines.join(" ") };
}

function parseContent(content: string): Block[] {
  const blocks = content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.flatMap<Block>((block) => {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    // A heading may be followed (in the same block) by its list/paragraph body.
    if (lines[0].startsWith("## ")) {
      const heading: Block = { kind: "h2", text: lines[0].slice(3).trim() };
      const rest = lines.slice(1);
      return rest.length > 0 ? [heading, parseLines(rest)] : [heading];
    }
    return [parseLines(lines)];
  });
}

function ContentBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-4">
      {blocks.map((block, i) => {
        if (block.kind === "h2") {
          return (
            <h2
              key={i}
              className="pt-2 text-xl font-bold leading-8 text-foreground sm:text-2xl"
            >
              {block.text}
            </h2>
          );
        }
        if (block.kind === "ul") {
          return (
            <ul key={i} className="space-y-2.5">
              {block.items.map((item, j) => (
                <li key={j} className="flex gap-2.5 leading-8">
                  <span
                    aria-hidden
                    className="mt-3 size-1.5 shrink-0 rounded-full bg-primary/60"
                  />
                  <span className="min-w-0 text-foreground/90">{item}</span>
                </li>
              ))}
            </ul>
          );
        }
        if (block.kind === "ol") {
          return (
            <ol key={i} className="space-y-2.5">
              {block.items.map((item, j) => (
                <li key={j} className="flex gap-2.5 leading-8">
                  <span
                    aria-hidden
                    className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-xs font-bold text-primary"
                  >
                    {FA_MARKER.includes(item.num[0]) ? item.num : toFaDigits(j + 1)}
                  </span>
                  <span className="min-w-0 text-foreground/90">{item.text}</span>
                </li>
              ))}
            </ol>
          );
        }
        return (
          <p key={i} className="leading-8 text-foreground/90">
            {block.text}
          </p>
        );
      })}
    </div>
  );
}

function toGuideSummary(
  g: {
    slug: string;
    title: string;
    excerpt: string | null;
    category: string | null;
    readingMinutes: number;
    publishedAt: Date;
  }
): GuideSummary {
  return {
    slug: g.slug,
    title: g.title,
    excerpt: g.excerpt,
    category: g.category,
    readingMinutes: g.readingMinutes,
    publishedAt: g.publishedAt,
  };
}

async function fetchGuide(slug: string) {
  return db.buyingGuide.findFirst({ where: { slug, isActive: true } });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = await fetchGuide(slug);
  if (!guide) return { title: "راهنمای خرید" };
  const description =
    guide.excerpt?.trim() || guide.content.slice(0, 155).replace(/\s+/g, " ");
  const keywords = guide.keywords
    ? guide.keywords
        .split(/[,،]/)
        .map((k) => k.trim())
        .filter(Boolean)
    : undefined;
  const canonical = `/buying-guide/${guide.slug}`;
  const socialDescription = description.slice(0, 160);
  return {
    title: guide.title,
    description: socialDescription,
    keywords,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: `${guide.title} | راهنمای خرید بلو هوم`,
      description: socialDescription,
      url: absoluteUrl(canonical),
      images: ["/brand/blue-home-logo-transparent.png"],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: socialDescription,
      images: ["/brand/blue-home-logo-transparent.png"],
    },
  };
}

export default async function BuyingGuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await fetchGuide(slug);
  if (!guide) notFound();

  const relatedRows = guide.category
    ? await db.buyingGuide.findMany({
        where: {
          isActive: true,
          category: guide.category,
          id: { not: guide.id },
        },
        orderBy: [{ publishedAt: "desc" }, { sortOrder: "asc" }],
        take: 3,
        select: {
          slug: true,
          title: true,
          excerpt: true,
          category: true,
          readingMinutes: true,
          publishedAt: true,
        },
      })
    : [];
  const related = relatedRows.map(toGuideSummary);

  const keywordList = guide.keywords
    ? guide.keywords
        .split(/[,،]/)
        .map((k) => k.trim())
        .filter(Boolean)
    : [];

  const blocks = parseContent(guide.content);

  const articleUrl = absoluteUrl(`/buying-guide/${guide.slug}`);
  const articleKeywords = guide.keywords
    ? guide.keywords.split(/[,،]/).map((keyword) => keyword.trim()).filter(Boolean)
    : undefined;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${articleUrl}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
        headline: guide.title,
        description:
          guide.excerpt?.trim() || guide.content.replace(/\s+/g, " ").slice(0, 160),
        datePublished: guide.publishedAt.toISOString(),
        dateModified: guide.updatedAt.toISOString(),
        inLanguage: "fa-IR",
        ...(guide.category ? { articleSection: guide.category } : {}),
        ...(articleKeywords?.length ? { keywords: articleKeywords } : {}),
        wordCount: guide.content.trim().split(/\s+/).filter(Boolean).length,
        publisher: { "@id": absoluteUrl("/#organization") },
      },
      createBreadcrumbListJsonLd([
        { name: "خانه", url: absoluteUrl("/") },
        { name: "راهنمای خرید", url: absoluteUrl("/buying-guide") },
        { name: guide.title, url: articleUrl },
      ]),
    ],
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
      <nav aria-label="مسیر صفحه" className="mb-5">
        <ol className="flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
          <li>
            <Link href="/" className="transition-colors hover:text-foreground">
              خانه
            </Link>
          </li>
          <li aria-hidden>
            <ChevronLeft className="size-3.5" />
          </li>
          <li>
            <Link
              href="/buying-guide"
              className="transition-colors hover:text-foreground"
            >
              راهنمای خرید
            </Link>
          </li>
          <li aria-hidden>
            <ChevronLeft className="size-3.5" />
          </li>
          <li aria-current="page" className="line-clamp-1 text-foreground/80">
            {guide.title}
          </li>
        </ol>
      </nav>

      <article aria-labelledby="guide-title">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {guide.category ? (
              <Badge variant="secondary">{guide.category}</Badge>
            ) : null}
            {guide.isFeatured ? (
              <Badge className="gap-1">
                <Sparkles className="size-3" aria-hidden />
                منتخب
              </Badge>
            ) : null}
          </div>
          <h1 id="guide-title" className="text-page-title leading-snug">
            {guide.title}
          </h1>
          {guide.excerpt ? (
            <p className="leading-7 text-muted-foreground">{guide.excerpt}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
            <span>{faDate(guide.publishedAt)}</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5" aria-hidden />
              {toFaDigits(guide.readingMinutes)} دقیقه مطالعه
            </span>
          </div>
        </header>

        {/* Gradient cover header (guides ship without photos by design) */}
        <div
          className="relative mt-6 grid h-44 place-items-center overflow-hidden rounded-xl bg-gradient-to-bl from-brand-blue-soft via-brand-blue-soft/70 to-background sm:h-52"
          aria-hidden
        >
          <span className="absolute -start-10 -top-10 size-40 rounded-full bg-primary/5" />
          <span className="absolute -bottom-12 -end-8 size-36 rounded-full bg-primary/10" />
          <BookOpen className="size-14 text-primary/50" />
        </div>

        <div className="mt-8">
          <ContentBlocks blocks={blocks} />
        </div>

        {keywordList.length > 0 ? (
          <footer className="mt-8 flex flex-wrap items-center gap-2">
            <Hash className="size-4 text-muted-foreground" aria-hidden />
            {keywordList.map((k) => (
              <Badge key={k} variant="outline" className="font-normal">
                {k}
              </Badge>
            ))}
          </footer>
        ) : null}
      </article>

      {/* Price / stock inquiry CTA — the store quotes by phone, no online prices */}
      <section
        aria-label="استعلام قیمت و موجودی"
        className="mt-8 flex flex-col items-start gap-4 rounded-xl border bg-muted/40 p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary">
            <PhoneCall className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold">قیمت فقط با تماس</h2>
            <p className="mt-1 text-helper">
              برای استعلام قیمت و موجودی مدل‌های معرفی‌شده در این راهنما با ما تماس
              بگیرید؛ کارشناسان فروشگاه راهنمایی‌تان می‌کنند.
            </p>
          </div>
        </div>
        <Button asChild className="shrink-0">
          <Link href="/contact">تماس با فروشگاه</Link>
        </Button>
      </section>

      {related.length > 0 ? (
        <section aria-labelledby="related-guides-heading" className="mt-10">
          <h2 id="related-guides-heading" className="mb-4 text-section-title">
            مقالات مرتبط
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <GuideCard key={r.slug} guide={r} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
