"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookOpen, Clock, Search, Sparkles, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { faDate, toFaDigits } from "@/lib/format";

export interface GuideSummary {
  slug: string;
  title: string;
  excerpt: string | null;
  category: string | null;
  readingMinutes: number;
  publishedAt: Date | string;
  isFeatured?: boolean;
}

/** Soft branded gradient cover placeholder (no external images needed). */
function GuideCover({ category }: { category: string | null }) {
  return (
    <div
      className="relative grid aspect-[16/8] place-items-center overflow-hidden bg-gradient-to-bl from-brand-blue-soft via-brand-blue-soft/70 to-background"
      aria-hidden
    >
      <span className="absolute -start-8 -top-8 size-28 rounded-full bg-primary/5" />
      <span className="absolute -bottom-10 -end-6 size-24 rounded-full bg-primary/10" />
      <BookOpen className="size-10 text-primary/50" />
      {category ? (
        <Badge
          variant="secondary"
          className="absolute start-3 top-3 bg-background/85 backdrop-blur-sm"
        >
          {category}
        </Badge>
      ) : null}
    </div>
  );
}

function MetaRow({ guide }: { guide: GuideSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <Clock className="size-3.5" aria-hidden />
        {toFaDigits(guide.readingMinutes)} دقیقه مطالعه
      </span>
      <span className="text-muted-foreground/50" aria-hidden>
        •
      </span>
      <span>{faDate(guide.publishedAt)}</span>
    </div>
  );
}

/** Compact guide card for the listing grid. */
export function GuideCard({ guide }: { guide: GuideSummary }) {
  return (
    <Card className="group h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
      <Link
        href={`/buying-guide/${guide.slug}`}
        className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <GuideCover category={guide.category} />
        <CardContent className="flex flex-1 flex-col gap-3 p-4">
          <h3 className="text-base font-bold leading-7 transition-colors group-hover:text-primary">
            {guide.title}
          </h3>
          {guide.excerpt ? (
            <p className="line-clamp-3 text-helper">{guide.excerpt}</p>
          ) : null}
          <div className="mt-auto pt-1">
            <MetaRow guide={guide} />
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}

/** Larger horizontal card for the featured strip. */
export function FeaturedGuideCard({ guide }: { guide: GuideSummary }) {
  return (
    <Card className="group h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
      <Link
        href={`/buying-guide/${guide.slug}`}
        className="flex h-full flex-col sm:flex-row focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <div className="relative w-full shrink-0 sm:w-44 md:w-52">
          <div
            className="grid h-full min-h-36 place-items-center bg-gradient-to-bl from-brand-blue-soft via-brand-blue-soft/70 to-background sm:min-h-full"
            aria-hidden
          >
            <BookOpen className="size-9 text-primary/50" />
          </div>
          <Badge className="absolute start-3 top-3 gap-1">
            <Sparkles className="size-3" aria-hidden />
            منتخب
          </Badge>
        </div>
        <CardContent className="flex flex-1 flex-col gap-3 p-4">
          {guide.category ? (
            <Badge variant="outline" className="w-fit">
              {guide.category}
            </Badge>
          ) : null}
          <h3 className="text-base font-bold leading-7 transition-colors group-hover:text-primary sm:text-lg">
            {guide.title}
          </h3>
          {guide.excerpt ? (
            <p className="line-clamp-3 text-helper">{guide.excerpt}</p>
          ) : null}
          <div className="mt-auto pt-1">
            <MetaRow guide={guide} />
          </div>
        </CardContent>
      </Link>
    </Card>
  );
}

/**
 * Client filter bar: free-text search (query param ?q=) and category chips
 * (?cat=...). Server page passes the current values down as props.
 */
export function GuideFilterBar({
  categories,
  q,
  cat,
}: {
  categories: string[];
  q: string;
  cat: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(q);
  const hasFilters = Boolean(q || cat);

  const buildHref = (overrides: Record<string, string | null> = {}) => {
    const search = new URLSearchParams();
    const merged: Record<string, string | null> = {
      q: q || null,
      cat: cat || null,
      ...overrides,
    };
    for (const [key, val] of Object.entries(merged)) {
      if (val) search.set(key, val);
    }
    const query = search.toString();
    return query ? `/buying-guide?${query}` : "/buying-guide";
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const next = value.trim();
    router.push(buildHref({ q: next || null, page: null }));
  };

  return (
    <div className="space-y-4">
      <form onSubmit={submitSearch} role="search" className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="جستجو در عنوان، خلاصه و کلیدواژه‌ها…"
            className="ps-9"
            aria-label="جستجوی راهنمای خرید"
            enterKeyHint="search"
          />
        </div>
        <Button type="submit">جستجو</Button>
        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setValue("");
              router.push("/buying-guide");
            }}
            className="gap-1.5"
          >
            <X className="size-4" aria-hidden />
            پاک کردن فیلترها
          </Button>
        ) : null}
      </form>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="فیلتر بر اساس موضوع"
      >
        {[
          { label: "همه", value: "" },
          ...categories.map((c) => ({ label: c, value: c })),
        ].map(({ label, value: catValue }) => {
          const isActive = cat === catValue;
          return (
            <Button
              key={label}
              asChild
              variant="outline"
              size="sm"
              className={cn(
                "h-9 rounded-full px-4",
                isActive &&
                  "border-transparent bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              <Link
                href={buildHref({ cat: catValue || null, page: null })}
                aria-current={isActive ? "true" : undefined}
              >
                {label}
              </Link>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
