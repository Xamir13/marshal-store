import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function pageWindow(page: number, totalPages: number): number[] {
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  const pages: number[] = [];
  for (let p = start; p <= end; p++) pages.push(p);
  return pages;
}

function toFa(value: number): string {
  const map = "۰۱۲۳۴۵۶۷۸۹";
  return String(value).replace(/\d/g, (d) => map[Number(d)]);
}

/**
 * Server-safe pagination for listing pages.
 * RTL layout: previous page sits on the right (ChevronRight).
 */
export function Pagination({
  page,
  totalPages,
  makeHref,
}: {
  page: number;
  totalPages: number;
  makeHref: (page: number) => string;
}) {
  if (!totalPages || totalPages <= 1) return null;

  const current = Math.min(Math.max(page, 1), totalPages);
  const pages = pageWindow(current, totalPages);
  const hasPrev = current > 1;
  const hasNext = current < totalPages;

  return (
    <nav
      aria-label="صفحه‌بندی نتایج"
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
    >
      {hasPrev ? (
        <Button variant="outline" size="sm" asChild>
          <Link href={makeHref(current - 1)} aria-label={`رفتن به صفحه ${toFa(current - 1)}`}>
            <ChevronRight className="size-4" aria-hidden />
            صفحه قبل
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled aria-disabled="true">
          <ChevronRight className="size-4" aria-hidden />
          صفحه قبل
        </Button>
      )}

      <ul className="flex items-center gap-1.5">
        {pages.map((p) => (
          <li key={p}>
            <Button
              variant={p === current ? "secondary" : "outline"}
              size="icon"
              className={cn(
                "size-9 text-sm",
                p === current && "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
              asChild={p !== current}
              aria-current={p === current ? "page" : undefined}
            >
              {p === current ? (
                <span>{toFa(p)}</span>
              ) : (
                <Link href={makeHref(p)} aria-label={`رفتن به صفحه ${toFa(p)}`}>
                  {toFa(p)}
                </Link>
              )}
            </Button>
          </li>
        ))}
      </ul>

      {hasNext ? (
        <Button variant="outline" size="sm" asChild>
          <Link href={makeHref(current + 1)} aria-label={`رفتن به صفحه ${toFa(current + 1)}`}>
            صفحه بعد
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled aria-disabled="true">
          صفحه بعد
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
      )}
    </nav>
  );
}
