"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowDownWideNarrow, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "oldest", label: "قدیمی‌ترین" },
  { value: "title", label: "بر اساس نام (الفبا)" },
  { value: "popular", label: "محبوب‌ترین" },
];

/**
 * Sort dropdown for listing pages.
 * Receives the current query params as a plain object (no function props across
 * the server/client boundary), rebuilds the URL with a new `sort` value and
 * resets pagination to the first page.
 */
export function SortSelect({
  current,
  params,
}: {
  current: string;
  params: Record<string, string>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const change = (sort: string) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    if (sort && sort !== "newest") search.set("sort", sort);
    else search.delete("sort");
    search.delete("page");
    const query = search.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  };

  return (
    <div className="flex items-center gap-2">
      <span className="hidden items-center gap-1.5 text-caption sm:flex">
        <ArrowDownWideNarrow className="size-4" aria-hidden />
        ترتیب نمایش:
      </span>
      <div className="relative">
        <Select value={current || "newest"} onValueChange={change}>
          <SelectTrigger
            size="sm"
            aria-label="تغییر ترتیب نمایش محصولات"
            className="min-w-36 bg-card"
          >
            {SORT_OPTIONS.find((o) => o.value === (current || "newest"))?.label ??
              "جدیدترین"}
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {pending && (
          <Loader2
            className="pointer-events-none absolute top-1/2 -left-6 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}
