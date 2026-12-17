"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Check, Info, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BidiText } from "@/components/shop/bidi-text";
import { ProductImage } from "@/components/shop/product-image";
import { AVAILABILITY } from "@/lib/types";
import {
  MISSING_VALUE_LABEL,
  buildComparisonRows,
  buildConclusion,
  type ComparisonProduct,
  type ComparisonRow,
} from "@/lib/comparison";
import { cn } from "@/lib/utils";

type Side = "first" | "second";

/* ---------------------------------------------------------------------------
 * Small shared pieces
 * ------------------------------------------------------------------------ */

function AvailabilityInline({ value }: { value: string }) {
  const meta = AVAILABILITY[value] ?? AVAILABILITY.IN_STOCK;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", meta.className)}>
      <span
        className={cn("size-1.5 rounded-full", value === "IN_STOCK" ? "bg-emerald-500" : "bg-muted-foreground/50")}
        aria-hidden
      />
      {meta.label}
    </span>
  );
}

function ProductImageBox({ product, className }: { product: ComparisonProduct; className?: string }) {
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg border bg-white", className)}>
      <ProductImage
        src={product.mainImage}
        alt={product.title}
        sizes="96px"
        compact
        fillContainer
      />
    </div>
  );
}

function SideBadge({ side }: { side: Side }) {
  return (
    <Badge
      className={cn(
        "text-[11px]",
        side === "first" ? "bg-primary hover:bg-primary" : "bg-secondary text-secondary-foreground hover:bg-secondary"
      )}
    >
      {side === "first" ? "محصول اول" : "محصول دوم"}
    </Badge>
  );
}

function MissingHint({ children }: { children?: string }) {
  return <span className="text-xs italic text-muted-foreground">{children ?? MISSING_VALUE_LABEL}</span>;
}

/** Verdict chip used on mobile stacked rows. */
function VerdictChip({ row }: { row: ComparisonRow }) {
  if (row.kind === "preference") {
    return (
      <Badge variant="outline" className="shrink-0 border-amber-300 bg-amber-50 text-[10px] text-amber-700">
        اولویت خریدار
      </Badge>
    );
  }
  if (row.winner === "a") {
    return <Badge className="shrink-0 bg-primary text-[10px] hover:bg-primary">برتری محصول اول</Badge>;
  }
  if (row.winner === "b") {
    return <Badge className="shrink-0 bg-primary text-[10px] hover:bg-primary">برتری محصول دوم</Badge>;
  }
  if (row.winner === "tie") {
    return (
      <Badge variant="outline" className="shrink-0 bg-white text-[10px] text-muted-foreground">
        برابر
      </Badge>
    );
  }
  return null;
}

/* ---------------------------------------------------------------------------
 * Desktop table pieces
 * ------------------------------------------------------------------------ */

function ProductColumnHeader({ product, side }: { product: ComparisonProduct; side: Side }) {
  return (
    <div className="flex items-start gap-3">
      <ProductImageBox product={product} className="size-16" />
      <div className="min-w-0 flex-1">
        <SideBadge side={side} />
        <p className="mt-1.5 text-sm font-bold leading-6">
          <Link href={`/products/${product.slug}`} className="line-clamp-2 hover:text-primary">
            {product.title}
          </Link>
        </p>
      </div>
    </div>
  );
}

function SpecCell({ row, side }: { row: ComparisonRow; side: "a" | "b" }) {
  const value = side === "a" ? row.valueA : row.valueB;
  const isWinner = row.winner === side;

  return (
    <TableCell
      className={cn("whitespace-normal align-top text-start leading-7", isWinner && "bg-accent/50")}
    >
      {value ? (
        <span className="flex items-start gap-1.5">
          {isWinner && <Check className="mt-1.5 size-4 shrink-0 text-primary" aria-hidden />}
          <span className="min-w-0 flex-1">
            <BidiText text={value} />
          </span>
          {isWinner && (
            <span className="sr-only">{side === "a" ? "برتری محصول اول" : "برتری محصول دوم"}</span>
          )}
        </span>
      ) : (
        <MissingHint />
      )}
    </TableCell>
  );
}

function IdentityCell({
  value,
  kind,
}: {
  value: string | null;
  kind: "text" | "availability";
}) {
  if (kind === "availability") {
    return (
      <TableCell className="whitespace-normal text-start">
        <AvailabilityInline value={value ?? "IN_STOCK"} />
      </TableCell>
    );
  }
  if (!value) {
    return (
      <TableCell className="whitespace-normal text-start">
        <MissingHint />
      </TableCell>
    );
  }
  return (
    <TableCell className="whitespace-normal text-start">
      <BidiText text={value} />
    </TableCell>
  );
}

function FeatureList({ items, label }: { items: string[]; label: string }) {
  if (items.length === 0) {
    return <MissingHint>امکاناتی برای این محصول ثبت نشده است</MissingHint>;
  }
  return (
    <ul className="space-y-2" aria-label={`ویژگی‌های ${label}`}>
      {items.map((feature, index) => (
        <li key={index} className="flex items-start gap-1.5 text-xs leading-6">
          <Check className="mt-1 size-3.5 shrink-0 text-emerald-600" aria-hidden />
          <span className="min-w-0">
            <BidiText text={feature} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function DesktopTable({ a, b, rows }: { a: ComparisonProduct; b: ComparisonProduct; rows: ComparisonRow[] }) {
  return (
    <div className="blue-home-scrollbar hidden overflow-x-auto pb-1 md:block" dir="rtl">
      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-44 whitespace-normal text-start! align-top">
              <span className="text-xs font-bold text-muted-foreground">ویژگی</span>
            </TableHead>
            <TableHead className="whitespace-normal text-start! align-top">
              <ProductColumnHeader product={a} side="first" />
            </TableHead>
            <TableHead className="whitespace-normal text-start! align-top">
              <ProductColumnHeader product={b} side="second" />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="w-44 whitespace-normal align-top text-start font-bold border-e">برند</TableCell>
            <IdentityCell value={a.brandTitle} kind="text" />
            <IdentityCell value={b.brandTitle} kind="text" />
          </TableRow>
          <TableRow>
            <TableCell className="w-44 whitespace-normal align-top text-start font-bold border-e">مدل</TableCell>
            <IdentityCell value={a.model} kind="text" />
            <IdentityCell value={b.model} kind="text" />
          </TableRow>
          <TableRow>
            <TableCell className="w-44 whitespace-normal align-top text-start font-bold border-e">
              وضعیت موجودی
            </TableCell>
            <IdentityCell value={a.availability} kind="availability" />
            <IdentityCell value={b.availability} kind="availability" />
          </TableRow>

          {rows.map((row, index) => (
            <TableRow key={row.key} className={cn(index % 2 === 1 && "bg-muted/50")}>
              <TableCell className="w-44 whitespace-normal align-top text-start border-e">
                <p className="font-bold">{row.key}</p>
                {row.explanation && (
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{row.explanation}</p>
                )}
                {row.detail && (
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{row.detail}</p>
                )}
                {row.caveat && (
                  <p className="mt-1 text-[11px] leading-5 text-muted-foreground/80">{row.caveat}</p>
                )}
                {row.kind === "preference" && (
                  <Badge
                    variant="outline"
                    className="mt-2 border-amber-300 bg-white text-[10px] text-amber-700"
                  >
                    اولویت خریدار
                  </Badge>
                )}
              </TableCell>
              <SpecCell row={row} side="a" />
              <SpecCell row={row} side="b" />
            </TableRow>
          ))}

          <TableRow className="bg-muted/30">
            <TableCell className="w-44 whitespace-normal align-top text-start font-bold border-e">
              ویژگی‌ها و قابلیت‌ها
            </TableCell>
            <TableCell className="whitespace-normal align-top text-start">
              <FeatureList items={a.features} label="محصول اول" />
            </TableCell>
            <TableCell className="whitespace-normal align-top text-start">
              <FeatureList items={b.features} label="محصول دوم" />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Mobile stacked pieces
 * ------------------------------------------------------------------------ */

function ProductMiniCard({ product, side }: { product: ComparisonProduct; side: Side }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-2.5",
        side === "first" ? "border-primary/40 bg-accent/30" : "bg-card"
      )}
    >
      <SideBadge side={side} />
      <ProductImageBox product={product} className="mx-auto mt-2 h-20 w-full max-w-28" />
      <p className="mt-2 line-clamp-2 min-h-10 text-xs font-bold leading-5">
        <Link href={`/products/${product.slug}`} className="hover:text-primary">
          {product.title}
        </Link>
      </p>
      <div className="mt-1">
        <AvailabilityInline value={product.availability} />
      </div>
    </div>
  );
}

function MobileValueBox({
  side,
  value,
  kind,
  highlight,
}: {
  side: Side;
  value: string | null;
  kind: "text" | "availability";
  highlight: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border p-2",
        highlight ? "border-primary bg-accent/50" : "border-border bg-muted/40"
      )}
    >
      <p className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
        {highlight && <Check className="size-3 text-primary" aria-hidden />}
        {side === "first" ? "محصول اول" : "محصول دوم"}
        {highlight && <span className="sr-only">برتری در این ویژگی</span>}
      </p>
      <div className="mt-1 min-w-0 break-words text-xs leading-6">
        {kind === "availability" ? (
          <AvailabilityInline value={value ?? "IN_STOCK"} />
        ) : value ? (
          <BidiText text={value} />
        ) : (
          <MissingHint />
        )}
      </div>
    </div>
  );
}

function MobileStack({
  a,
  b,
  rows,
}: {
  a: ComparisonProduct;
  b: ComparisonProduct;
  rows: ComparisonRow[];
}) {
  const identityRows: { label: string; a: string | null; b: string | null; kind: "text" | "availability" }[] = [
    { label: "برند", a: a.brandTitle, b: b.brandTitle, kind: "text" },
    { label: "مدل", a: a.model, b: b.model, kind: "text" },
    { label: "وضعیت موجودی", a: a.availability, b: b.availability, kind: "availability" },
  ];

  return (
    <div className="space-y-4 md:hidden" dir="rtl">
      <div className="grid grid-cols-2 gap-2.5">
        <ProductMiniCard product={a} side="first" />
        <ProductMiniCard product={b} side="second" />
      </div>

      {identityRows.map((row) => (
        <div key={row.label} className="rounded-xl border p-3">
          <p className="text-sm font-bold">{row.label}</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <MobileValueBox side="first" value={row.a} kind={row.kind} highlight={false} />
            <MobileValueBox side="second" value={row.b} kind={row.kind} highlight={false} />
          </div>
        </div>
      ))}

      {rows.map((row) => (
        <div key={row.key} className="rounded-xl border p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="text-sm font-bold">{row.key}</p>
            <VerdictChip row={row} />
          </div>
          {row.explanation && (
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{row.explanation}</p>
          )}
          {row.detail && (
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{row.detail}</p>
          )}
          {row.caveat && (
            <p className="mt-1 text-[11px] leading-5 text-muted-foreground/80">{row.caveat}</p>
          )}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <MobileValueBox
              side="first"
              value={row.valueA}
              kind="text"
              highlight={row.winner === "a"}
            />
            <MobileValueBox
              side="second"
              value={row.valueB}
              kind="text"
              highlight={row.winner === "b"}
            />
          </div>
        </div>
      ))}

      <div className="rounded-xl border p-3">
        <p className="text-sm font-bold">ویژگی‌ها و قابلیت‌ها</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-2">
            <p className="text-[10px] font-medium text-muted-foreground">محصول اول</p>
            <div className="mt-1">
              <FeatureList items={a.features} label="محصول اول" />
            </div>
          </div>
          <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-2">
            <p className="text-[10px] font-medium text-muted-foreground">محصول دوم</p>
            <div className="mt-1">
              <FeatureList items={b.features} label="محصول دوم" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Conclusion
 * ------------------------------------------------------------------------ */

function AdvantageList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-accent bg-white/70 p-3">
      <p className="text-xs font-bold text-accent-foreground">{title}</p>
      {items.length === 0 ? (
        <p className="mt-2 text-xs leading-6 text-muted-foreground">برتری عینی ثبت نشده است</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-1.5 text-xs leading-6 text-foreground/90">
              <Check className="mt-1 size-3.5 shrink-0 text-emerald-600" aria-hidden />
              <span className="min-w-0">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ConclusionBlock({
  a,
  b,
  conclusion,
}: {
  a: ComparisonProduct;
  b: ComparisonProduct;
  conclusion: ReturnType<typeof buildConclusion>;
}) {
  return (
    <div
      role="region"
      aria-label="نتیجه‌گیری مقایسه"
      className="rounded-xl border border-accent bg-brand-blue-soft/60 p-4 sm:p-6"
      dir="rtl"
    >
      {conclusion.winner && (
        <p className="mb-3 flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-bold text-primary-foreground">
          <Trophy className="size-4 shrink-0" aria-hidden />
          <span className="min-w-0">
            {conclusion.winner === "a" ? a.title : b.title} در مقایسه‌های عینی پیشتاز است
          </span>
        </p>
      )}

      <h3 className="text-card-title text-start">نتیجه‌گیری مقایسه</h3>
      <p className="mt-2 text-start text-sm leading-7 text-accent-foreground">{conclusion.summary}</p>

      {(conclusion.advantagesA.length > 0 || conclusion.advantagesB.length > 0) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <AdvantageList title={`برتری‌های ${a.title}`} items={conclusion.advantagesA} />
          <AdvantageList title={`برتری‌های ${b.title}`} items={conclusion.advantagesB} />
        </div>
      )}

      {conclusion.objectiveCount > 0 && (
        <p className="mt-3 text-xs leading-6 text-muted-foreground">
          برتری‌های عینی — محصول اول: {conclusion.winsA} مورد • محصول دوم: {conclusion.winsB} مورد
          {conclusion.ties > 0 ? ` • برابر: ${conclusion.ties} مورد` : ""}
        </p>
      )}

      <p className="mt-3 flex items-start gap-1.5 text-caption">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        این تحلیل به‌صورت خودکار و تنها بر اساس مشخصات ثبت‌شده تولید می‌شود و جایگزین مشاوره تخصصی فروشگاه بلو هوم نیست.
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------------------
 * Public view
 * ------------------------------------------------------------------------ */

export function ComparisonView({ a, b }: { a: ComparisonProduct; b: ComparisonProduct }) {
  const rows = useMemo(() => buildComparisonRows(a, b), [a, b]);
  const conclusion = useMemo(() => buildConclusion(rows, a.title, b.title), [rows, a.title, b.title]);

  return (
    <div className="space-y-6">
      <MobileStack a={a} b={b} rows={rows} />
      <DesktopTable a={a} b={b} rows={rows} />
      <ConclusionBlock a={a} b={b} conclusion={conclusion} />
    </div>
  );
}
