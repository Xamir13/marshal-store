"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Package, RefreshCcw, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/shop/product-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { toFaDigits } from "@/lib/format";

interface AdminProduct {
  id: string;
  title: string;
  slug: string;
  mainImage: string | null;
  isActive: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isDailyDeal: boolean;
  isSpecialOffer: boolean;
  isNewArrival: boolean;
  isPopular: boolean;
  sortOrder: number;
  brand?: { id: string; title: string } | null;
  category?: { id: string; title: string } | null;
}

const FLAG_TABS = [
  { key: "isFeatured", label: "محصولات منتخب" },
  { key: "isBestSeller", label: "پرفروش‌ها" },
  { key: "isDailyDeal", label: "شگفت‌انگیز" },
  { key: "isSpecialOffer", label: "ویژه" },
  { key: "isNewArrival", label: "جدید" },
  { key: "isPopular", label: "محبوب" },
] as const;

type FlagKey = (typeof FLAG_TABS)[number]["key"];

const SEARCH_RESULT_LIMIT = 20;

export function PromotionsManager() {
  const { toast } = useToast();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FlagKey>("isFeatured");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/products?all=1", { cache: "no-store" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "خطا در دریافت فهرست محصولات");
      const items = (payload?.items ?? []) as AdminProduct[];
      setProducts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت فهرست محصولات");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** Optimistically toggle a section flag; rolls back on failure. */
  const toggleFlag = useCallback(
    async (product: AdminProduct, key: FlagKey, next: boolean) => {
      const previous = product[key];
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, [key]: next } : p)));
      try {
        const res = await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ [key]: next }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error ?? "ذخیره تغییر ناموفق بود");
        toast({
          title: next ? "محصول به بخش اضافه شد" : "محصول از بخش حذف شد",
          description: product.title,
        });
        return true;
      } catch (err) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, [key]: previous } : p))
        );
        toast({
          title: "خطا",
          description: err instanceof Error ? err.message : "ذخیره تغییر ناموفق بود",
          variant: "destructive",
        });
        return false;
      }
    },
    [toast]
  );

  /** Persist a new sort order for a product; returns success (false keeps old value). */
  const saveSortOrder = useCallback(
    async (product: AdminProduct, value: number) => {
      const previous = product.sortOrder;
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, sortOrder: value } : p)));
      try {
        const res = await fetch(`/api/admin/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: value }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error ?? "ذخیره ترتیب نمایش ناموفق بود");
        toast({ title: "ترتیب نمایش ذخیره شد", description: product.title });
        return true;
      } catch (err) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, sortOrder: previous } : p))
        );
        toast({
          title: "خطا",
          description: err instanceof Error ? err.message : "ذخیره ترتیب نمایش ناموفق بود",
          variant: "destructive",
        });
        return false;
      }
    },
    [toast]
  );

  const counts = useMemo(() => {
    const result = {} as Record<FlagKey, number>;
    for (const tab of FLAG_TABS) {
      result[tab.key] = products.filter((p) => p[tab.key]).length;
    }
    return result;
  }, [products]);

  if (loading) {
    return (
      <Card className="py-6">
        <CardContent className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-9 w-full max-w-xl" />
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="py-6">
        <CardContent className="flex flex-col items-center gap-3 text-center">
          <p className="text-muted-foreground text-sm">{error}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCcw aria-hidden="true" />
            تلاش دوباره
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="py-6">
      <CardContent className="flex flex-col gap-4">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as FlagKey)}>
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
            {FLAG_TABS.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key} className="gap-1.5">
                {tab.label}
                <Badge variant="secondary" className="px-1.5 py-0 text-[11px]">
                  {toFaDigits(counts[tab.key])}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 end-3 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جستجوی محصول بر اساس عنوان"
                aria-label="جستجوی محصول"
                className="pe-9"
              />
            </div>
            <Button variant="outline" size="sm" onClick={() => void load()} className="shrink-0">
              <RefreshCcw aria-hidden="true" />
              بازخوانی فهرست
            </Button>
          </div>

          {FLAG_TABS.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-4">
              <ProductFlagList
                products={products}
                flagKey={tab.key}
                query={query.trim()}
                onToggle={toggleFlag}
                onSaveSortOrder={saveSortOrder}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}

function ProductFlagList({
  products,
  flagKey,
  query,
  onToggle,
  onSaveSortOrder,
}: {
  products: AdminProduct[];
  flagKey: FlagKey;
  query: string;
  onToggle: (product: AdminProduct, key: FlagKey, next: boolean) => Promise<boolean>;
  onSaveSortOrder: (product: AdminProduct, value: number) => Promise<boolean>;
}) {
  const { rows, hasMore } = useMemo(() => {
    const flagged = products
      .filter((p) => p[flagKey])
      .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "fa"));

    if (!query) return { rows: flagged.map((p) => ({ product: p, addable: false })), hasMore: false };

    const matches = products.filter((p) => p.title.includes(query));
    const unflaggedMatches = matches
      .filter((p) => !p[flagKey])
      .sort((a, b) => a.title.localeCompare(b.title, "fa"));

    const combined = [
      ...matches.filter((p) => p[flagKey]).sort((a, b) => a.sortOrder - b.sortOrder),
      ...unflaggedMatches.slice(0, SEARCH_RESULT_LIMIT),
    ].map((p) => ({ product: p, addable: !p[flagKey] }));

    return { rows: combined, hasMore: unflaggedMatches.length > SEARCH_RESULT_LIMIT };
  }, [products, flagKey, query]);

  if (rows.length === 0) {
    return (
      <div className="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
        {query
          ? "محصولی با این عنوان یافت نشد"
          : "هنوز محصولی به این بخش اضافه نشده است. برای افزودن، عنوان محصول را جستجو کنید و کلید آن را روشن کنید."}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {hasMore ? (
        <p className="text-muted-foreground mb-2 text-xs">
          تنها {toFaDigits(SEARCH_RESULT_LIMIT)} نتیجه اول جستجو نمایش داده می‌شود
        </p>
      ) : null}
      {rows.map(({ product, addable }) => (
        <div
          key={product.id}
          className="flex flex-wrap items-center gap-3 border-b px-2 py-3 last:border-b-0"
        >
          <div className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-white">
            <ProductImage
              src={product.mainImage}
              alt={product.title}
              sizes="48px"
              compact
              fillContainer
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="line-clamp-1 text-sm font-medium">{product.title}</span>
              {!product.isActive ? (
                <Badge variant="outline" className="shrink-0">
                  غیرفعال
                </Badge>
              ) : null}
            </div>
            <span className="text-muted-foreground block truncate text-xs">
              {[product.brand?.title, product.category?.title].filter(Boolean).join(" • ") || "بدون برند و دسته‌بندی"}
            </span>
          </div>
          {!addable ? (
            <SortOrderInput
              value={product.sortOrder}
              onSave={(value) => onSaveSortOrder(product, value)}
            />
          ) : null}
          <div className="flex items-center gap-2">
            <Switch
              checked={product[flagKey]}
              onCheckedChange={(next) => {
                void onToggle(product, flagKey, next);
              }}
              aria-label={
                product[flagKey]
                  ? `حذف ${product.title} از این بخش`
                  : `افزودن ${product.title} به این بخش`
              }
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Number input that persists on blur or Enter, only when the value changed. */
function SortOrderInput({
  value,
  onSave,
}: {
  value: number;
  onSave: (value: number) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = async () => {
    const parsed = Number.parseInt(draft, 10);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 9999) {
      setDraft(String(value));
      return;
    }
    if (parsed === value) return;
    const success = await onSave(parsed);
    if (!success) setDraft(String(value));
  };

  return (
    <Input
      type="number"
      dir="ltr"
      min={0}
      max={9999}
      value={draft}
      aria-label="ترتیب نمایش (عدد کوچک‌تر، بالاتر)"
      className="w-20 text-center"
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => void commit()}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          void commit();
        }
      }}
    />
  );
}
