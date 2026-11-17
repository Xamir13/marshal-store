"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Store } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shop/empty-state";
import { getCategoryTileClasses } from "@/components/site/category-icons";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface BrandDirectoryItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  logo: string | null;
  productCount: number;
}

function brandInitial(title: string, slug: string): string {
  const first = title.trim()[0] ?? slug.trim()[0] ?? "؟";
  return /[A-Za-z]/.test(first) ? first.toUpperCase() : first;
}

/**
 * Brand logo tile — shows the official logo file when available, otherwise a
 * clean typographic fallback on a soft brand-colored tile. Never renders a
 * broken image; wide, square and circular logos all fit via object-contain.
 */
export function BrandLogoTile({
  title,
  slug,
  logo,
  positionIndex = 0,
  className,
  logoClassName,
}: {
  title: string;
  slug: string;
  logo: string | null;
  positionIndex?: number;
  className?: string;
  /** Extra classes for the inner logo/fallback area. */
  logoClassName?: string;
}) {
  return (
    <span
      className={cn(
        "relative grid place-items-center overflow-hidden",
        logo ? "bg-white" : getCategoryTileClasses(positionIndex),
        !logo && "rounded-xl",
        className
      )}
      aria-hidden={false}
    >
      {logo ? (
        <img
          src={logo}
          alt={`لوگوی برند ${title}`}
          loading="lazy"
          className={cn("size-full object-contain", logoClassName ?? "p-3")}
        />
      ) : (
        <span className="select-none text-3xl font-black leading-none">{brandInitial(title, slug)}</span>
      )}
    </span>
  );
}

export function BrandDirectory({ brands }: { brands: BrandDirectoryItem[] }) {
  const [query, setQuery] = useState("");
  const [letter, setLetter] = useState<string | null>(null);

  const letters = useMemo(() => {
    const set = new Set<string>();
    for (const brand of brands) {
      const first = brand.title.trim()[0];
      if (first) set.add(first);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "fa"));
  }, [brands]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return brands.filter((brand) => {
      const matchesLetter = !letter || brand.title.trim().startsWith(letter);
      const matchesQuery =
        !term ||
        brand.title.toLowerCase().includes(term) ||
        (brand.description ?? "").toLowerCase().includes(term);
      return matchesLetter && matchesQuery;
    });
  }, [brands, query, letter]);

  return (
    <div className="space-y-6">
      {/* Search + letter filter */}
      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search
            className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجوی برند..."
            aria-label="جستجوی برند"
            className="ps-9"
          />
        </div>
        {letters.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="فیلتر بر اساس حرف اول">
            <button
              type="button"
              onClick={() => setLetter(null)}
              aria-pressed={letter === null}
              className={cn(
                "min-h-8 rounded-full border px-3 text-sm font-bold transition-colors",
                letter === null
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "bg-card hover:bg-accent hover:text-accent-foreground"
              )}
            >
              همه
            </button>
            {letters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLetter((current) => (current === item ? null : item))}
                aria-pressed={letter === item}
                className={cn(
                  "min-h-8 min-w-8 rounded-full border px-3 text-sm font-bold transition-colors",
                  letter === item
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {item}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-helper" aria-live="polite">
        {toFaDigits(filtered.length)} برند
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          title="برندی با این مشخصات یافت نشد"
          description="عبارت جستجو یا حرف انتخاب‌شده را تغییر دهید؛ یا همه برندها را ببینید."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setLetter(null);
              }}
              className="rounded-lg border bg-background px-4 py-2 text-sm font-bold transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              نمایش همه برندها
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 lg:gap-5">
          {filtered.map((brand, index) => (
            <Link
              key={brand.id}
              href={`/brands/${brand.slug}`}
              aria-label={`مشاهده محصولات برند ${brand.title}`}
              className="group flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-white p-4 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
            >
              {/* Large logo stage — any logo shape fits without distortion */}
              <span className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-border/70">
                <BrandLogoTile
                  title={brand.title}
                  slug={brand.slug}
                  logo={brand.logo}
                  positionIndex={index}
                  className={cn(
                    "absolute inset-2 overflow-hidden",
                    !brand.logo ? "rounded-lg" : "rounded-md bg-transparent"
                  )}
                  logoClassName="size-full object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                />
              </span>

              <span className="flex min-h-12 min-w-0 flex-col items-center justify-between gap-1 text-center">
                <span className="line-clamp-2 min-w-0 text-[15px] font-bold leading-7 [overflow-wrap:anywhere] transition-colors group-hover:text-primary">
                  {brand.title}
                </span>
                <span className="flex min-w-0 items-center gap-1 text-caption">
                  <Store className="size-3 shrink-0" aria-hidden />
                  {toFaDigits(brand.productCount)} محصول
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
