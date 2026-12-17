"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CircleAlert,
  GitCompareArrows,
  Loader2,
  RefreshCcw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ComparisonView } from "@/components/shop/comparison-view";
import { ProductImage } from "@/components/shop/product-image";
import { AVAILABILITY } from "@/lib/types";
import type { ComparisonProduct } from "@/lib/comparison";
import { cn } from "@/lib/utils";

export interface ComparisonCandidate {
  slug: string;
  title: string;
  model: string | null;
  brandTitle: string | null;
  mainImage: string | null;
  availability: string;
}

interface ComparePairResponse {
  category: { slug: string; title: string } | null;
  a: ComparisonProduct;
  b: ComparisonProduct;
}

interface ComparisonSectionProps {
  /** Product A — the product being viewed (passed from the server page). */
  product: ComparisonProduct;
  categorySlug: string;
  categoryTitle: string | null;
  /** When true, no top margin is added (rendered inside a tab panel). */
  embedded?: boolean;
}

/**
 * BETA product comparison for the product details page.
 * Product A is the current product; Product B is picked from a modal that
 * lists only other active products of the same category (via the compare API).
 */
export function ComparisonSection({ product, categorySlug, categoryTitle, embedded = false }: ComparisonSectionProps) {
  const { toast } = useToast();

  const [productA, setProductA] = useState<ComparisonProduct>(product);
  const [productB, setProductB] = useState<ComparisonProduct | null>(null);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [candidates, setCandidates] = useState<ComparisonCandidate[] | null>(null);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidatesError, setCandidatesError] = useState<string | null>(null);

  const [pairLoading, setPairLoading] = useState(false);
  const [pairError, setPairError] = useState<string | null>(null);

  useEffect(() => {
    setProductA(product);
  }, [product]);

  /* ----- Candidate loading (lazy: first time the modal opens) ----- */
  const loadCandidates = useCallback(async () => {
    setCandidatesLoading(true);
    setCandidatesError(null);
    try {
      const res = await fetch(
        `/api/products/compare?category=${encodeURIComponent(categorySlug)}&exclude=${encodeURIComponent(product.slug)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "دریافت فهرست محصولات ناموفق بود");
      setCandidates(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setCandidates(null);
      setCandidatesError(err instanceof Error ? err.message : "خطای شبکه در دریافت فهرست محصولات");
    } finally {
      setCandidatesLoading(false);
    }
  }, [categorySlug, product.slug]);

  const openPicker = useCallback(() => {
    setPickerOpen(true);
    if (candidates === null && !candidatesLoading && !candidatesError) {
      void loadCandidates();
    }
  }, [candidates, candidatesLoading, candidatesError, loadCandidates]);

  /* ----- Pair selection ----- */
  const selectPair = useCallback(
    async (candidate: ComparisonCandidate) => {
      setPickerOpen(false);
      setSearch("");
      setPairLoading(true);
      setPairError(null);
      try {
        const res = await fetch(
          `/api/products/compare?a=${encodeURIComponent(product.slug)}&b=${encodeURIComponent(candidate.slug)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "دریافت اطلاعات مقایسه ناموفق بود");
        const payload = data as ComparePairResponse;
        setProductA(payload.a);
        setProductB(payload.b);
      } catch (err) {
        setProductB(null);
        const message = err instanceof Error ? err.message : "خطای شبکه در دریافت اطلاعات مقایسه";
        setPairError(message);
        toast({ title: "خطا در مقایسه", description: message, variant: "destructive" });
      } finally {
        setPairLoading(false);
      }
    },
    [product.slug, toast]
  );

  const removeB = useCallback(() => {
    setProductB(null);
    setPairError(null);
    setProductA(product);
  }, [product]);

  const filteredCandidates = useMemo(() => {
    if (!candidates) return [];
    const term = search.trim().toLowerCase();
    if (!term) return candidates;
    return candidates.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        (item.model ?? "").toLowerCase().includes(term) ||
        (item.brandTitle ?? "").toLowerCase().includes(term)
    );
  }, [candidates, search]);

  if (!categorySlug) return null;

  return (
    <section aria-labelledby="comparison-heading" className={embedded ? "scroll-mt-24" : "mt-12 scroll-mt-24"}>
      <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
        {/* Header: BETA badge sits at the visual top-right (RTL start side) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              dir="ltr"
              aria-hidden
              className="rounded-md bg-brand-red px-2 py-1 text-xs font-extrabold tracking-wide text-white"
            >
              BETA
            </span>
            <span className="sr-only">نسخه آزمایشی مقایسه محصولات</span>
            <div>
              <h2 id="comparison-heading" className="text-section-title text-start">
                مقایسه محصولات
              </h2>
              {categoryTitle && (
                <p className="mt-0.5 text-helper">
                  دسته‌بندی: {categoryTitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {productB ? (
              <>
                <Button type="button" variant="outline" onClick={openPicker} className="min-h-11">
                  <RefreshCcw className="size-4" aria-hidden />
                  تغییر محصول دوم
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={removeB}
                  aria-label="حذف مقایسه و بازگشت به حالت اولیه"
                  className="min-h-11 text-brand-red hover:bg-brand-red-soft hover:text-brand-red"
                >
                  <X className="size-4" aria-hidden />
                  حذف مقایسه
                </Button>
              </>
            ) : (
              <Button type="button" onClick={openPicker} className="min-h-11">
                <GitCompareArrows className="size-4" aria-hidden />
                انتخاب محصول دوم
              </Button>
            )}
          </div>
        </header>

        <div className="p-4 sm:p-6">
          {pairLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/40 px-4 py-14 text-center">
              <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
              <p className="text-sm font-medium text-muted-foreground">در حال آماده‌سازی مقایسه…</p>
            </div>
          ) : pairError ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-brand-red/30 bg-brand-red-soft px-4 py-10 text-center">
              <CircleAlert className="size-7 text-brand-red" aria-hidden />
              <p className="text-sm font-medium text-brand-red">{pairError}</p>
              <Button type="button" variant="outline" onClick={openPicker} className="min-h-11">
                انتخاب محصول دوم
              </Button>
            </div>
          ) : productB ? (
            <ComparisonView a={productA} b={productB} />
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/40 px-4 py-12 text-center">
              <GitCompareArrows className="size-8 text-primary" aria-hidden />
              <p className="max-w-md text-sm leading-7 text-muted-foreground">
                محصول حاضر به‌عنوان «محصول اول» در نظر گرفته شده است. برای شروع مقایسه، محصول دوم را از
                همین دسته‌بندی انتخاب کنید تا مشخصات فنی، ویژگی‌ها و وضعیت موجودی دو محصول کنار هم
                نمایش داده شود.
              </p>
              <Button type="button" onClick={openPicker} className="min-h-11">
                <GitCompareArrows className="size-4" aria-hidden />
                انتخاب محصول دوم
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* ----- Product B picker modal ----- */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-h-[85vh] overflow-hidden sm:max-w-lg [&_[data-slot=dialog-close]]:end-4 [&_[data-slot=dialog-close]]:right-auto">
          <DialogHeader className="items-start text-start sm:text-start">
            <DialogTitle>انتخاب محصول دوم برای مقایسه</DialogTitle>
            <DialogDescription>
              فقط محصولات فعالِ دسته‌بندی {categoryTitle ? `«${categoryTitle}»` : "حاضر"} نمایش داده می‌شوند؛
              «{product.title}» (محصول اول) در این فهرست نیست.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جستجو بر اساس نام، برند یا مدل…"
              aria-label="جستجوی محصول برای مقایسه"
              className="min-h-11 ps-9"
            />
          </div>

          <div
            aria-label="فهرست محصولات قابل مقایسه"
            className="blue-home-scrollbar -mx-1 max-h-80 overflow-y-auto px-1 pb-1 sm:max-h-96"
          >
            {candidatesLoading ? (
              <div className="space-y-2" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
            ) : candidatesError ? (
              <div className="flex flex-col items-center gap-3 rounded-lg border border-brand-red/30 bg-brand-red-soft px-4 py-8 text-center">
                <CircleAlert className="size-6 text-brand-red" aria-hidden />
                <p className="text-sm text-brand-red">{candidatesError}</p>
                <Button type="button" variant="outline" onClick={() => void loadCandidates()} className="min-h-11">
                  تلاش دوباره
                </Button>
              </div>
            ) : filteredCandidates.length === 0 ? (
              <div className="rounded-lg border border-dashed bg-muted/40 px-4 py-10 text-center">
                <p className="text-sm leading-7 text-muted-foreground">
                  {search.trim()
                    ? "محصولی با این عنوان در این دسته‌بندی یافت نشد."
                    : "در حال حاضر محصول دیگری برای مقایسه در این دسته‌بندی موجود نیست"}
                </p>
              </div>
            ) : (
              filteredCandidates.map((item) => {
                const availability = AVAILABILITY[item.availability] ?? AVAILABILITY.IN_STOCK;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => void selectPair(item)}
                    aria-label={`مقایسه با ${item.title}`}
                    className="flex min-h-[64px] w-full items-center gap-3 rounded-lg border p-2.5 text-start transition-colors hover:border-primary hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-white">
                      <ProductImage
                        src={item.mainImage}
                        alt={item.title}
                        sizes="48px"
                        compact
                        fillContainer
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{item.title}</span>
                      <span className="mt-0.5 block text-caption">
                        {item.brandTitle ?? "بدون برند"}
                        {item.model && (
                          <>
                            {" • "}
                            <span dir="ltr" className="inline-block font-medium">
                              {item.model}
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                    <span
                      className={cn("shrink-0 text-[10px] font-medium", availability.className)}
                    >
                      {availability.label}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {candidates && candidates.length > 0 && !candidatesLoading && (
            <Badge variant="outline" className="w-fit bg-muted text-caption font-normal">
              {candidates.length} محصول قابل مقایسه در این دسته‌بندی
            </Badge>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
