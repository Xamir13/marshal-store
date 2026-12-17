"use client";

import { useRef, useState } from "react";
import { Loader2, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/shop/product-image";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/**
 * Product main-image manager.
 *
 * The uploaded photo is preserved exactly as it is (no AI background
 * removal, no cutout). The BLUE HOME brand template is applied automatically
 * at display time, so the preview below shows precisely what shoppers will
 * see on the storefront.
 */

export interface ProductImagePatch {
  mainImage?: string | null;
  originalImage?: string | null;
  bgRemoved?: boolean;
}

interface ProductMainImageManagerProps {
  processedUrl: string | null;
  originalUrl: string | null;
  bgRemoved: boolean;
  disabled?: boolean;
  onChange: (patch: ProductImagePatch) => void;
}

export function ProductMainImageManager({
  processedUrl,
  disabled,
  onChange,
}: ProductMainImageManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ type: "error" | "info"; message: string } | null>(null);

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    if (file.size > 4 * 1024 * 1024) {
      const message = "حجم تصویر حداکثر ۴ مگابایت است";
      setNotice({ type: "error", message });
      toast({ title: "حجم تصویر زیاد است", description: message, variant: "destructive" });
      return;
    }

    setUploading(true);
    setNotice({ type: "info", message: "در حال بارگذاری تصویر محصول..." });
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/product-image", { method: "POST", body: formData });
      const data = (await res.json().catch(() => ({}))) as {
        originalUrl?: string | null;
        processedUrl?: string;
        error?: string;
      };

      if (res.ok && data.processedUrl) {
        setNotice(null);
        onChange({
          mainImage: data.processedUrl,
          originalImage: data.originalUrl ?? data.processedUrl,
          bgRemoved: false,
        });
        toast({
          title: "تصویر محصول بارگذاری شد",
          description: "تصویر محصول روی پس‌زمینهٔ سفید همراه با نشان بلو هوم نمایش داده می‌شود",
        });
        return;
      }

      setNotice({ type: "error", message: data.error ?? "بارگذاری تصویر ناموفق بود" });
      toast({
        title: "بارگذاری ناموفق بود",
        description: data.error ?? "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } catch {
      setNotice({
        type: "error",
        message: "ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:max-w-sm">
        {/* Current image preview — exactly as shoppers see it (on the brand template) */}
        {processedUrl ? (
          <figure className="overflow-hidden rounded-xl border-2 border-primary/40 bg-muted/60">
            <div className="relative aspect-square">
              <ProductImage src={processedUrl} alt="تصویر اصلی محصول" sizes="300px" />
              {uploading && (
                <div className="absolute inset-0 grid place-items-center bg-background/70">
                  <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
                </div>
              )}
            </div>
            <figcaption className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="text-caption font-medium">تصویر نمایش در سایت</span>
              <Badge className="border-transparent bg-emerald-100 text-emerald-800">
                پس‌زمینهٔ سفید بلو هوم
              </Badge>
            </figcaption>
          </figure>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
            aria-label="بارگذاری تصویر اصلی محصول"
            className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 px-4 py-8 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 hover:text-accent-foreground disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="size-6 animate-spin" aria-hidden />
            ) : (
              <Upload className="size-6" aria-hidden />
            )}
            <span className="text-sm font-medium">
              {uploading ? "در حال بارگذاری..." : "بارگذاری تصویر محصول"}
            </span>
            <span className="text-caption text-center">
              تصویر اصلی حفظ می‌شود و روی پس‌زمینه استاندارد فروشگاه (لوگوی بلو هوم) نمایش داده می‌شود
            </span>
          </button>
        )}
      </div>

      {notice && (
        <p
          role={notice.type === "error" ? "alert" : "status"}
          className={cn(
            "rounded-lg px-3 py-2 text-caption leading-6",
            notice.type === "error"
              ? "bg-brand-red-soft text-brand-red"
              : "bg-brand-blue-soft text-accent-foreground"
          )}
        >
          {notice.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={disabled || uploading}
        >
          <Upload className="size-3.5" aria-hidden />
          {processedUrl ? "بارگذاری تصویر جدید" : "بارگذاری تصویر"}
        </Button>
        {processedUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:bg-brand-red-soft hover:text-destructive"
            onClick={() => {
              setNotice(null);
              onChange({ mainImage: null, originalImage: null, bgRemoved: false });
            }}
            disabled={disabled || uploading}
            aria-label="حذف تصویر اصلی"
          >
            <Trash2 className="size-3.5" aria-hidden />
            حذف
          </Button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleUpload}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <p className="text-caption">
        JPG، PNG یا WebP تا ۴ مگابایت. تصویر اصلی محصول بدون هیچ تغییری حفظ می‌شود و به‌صورت
        یکنواخت روی پس‌زمینه استاندارد فروشگاه (نشان بلو هوم) در سراسر سایت نمایش داده می‌شود.
      </p>
    </div>
  );
}
