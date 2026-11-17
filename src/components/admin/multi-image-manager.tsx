"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { ProductImage } from "@/components/shop/product-image";
import { toast } from "@/hooks/use-toast";

export interface MultiImageManagerProps {
  value: string[];
  onChange: (urls: string[]) => void;
}

/**
 * Gallery editor: grid of uploaded image thumbnails with remove buttons plus
 * an upload tile that appends to the list. First image becomes the product
 * main image (handled server-side).
 */
export function MultiImageManager({ value, onChange }: MultiImageManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const images = Array.isArray(value) ? value.filter((u) => typeof u === "string" && u) : [];

  function removeAt(index: number) {
    onChange(images.filter((_, i) => i !== index));
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const tooLarge = files.filter((file) => file.size > 4 * 1024 * 1024);
    const acceptedFiles = files.filter((file) => file.size <= 4 * 1024 * 1024);
    if (tooLarge.length > 0) {
      toast({
        title: "بعضی تصاویر بیش از حد بزرگ هستند",
        description: "حجم هر تصویر باید حداکثر ۴ مگابایت باشد",
        variant: "destructive",
      });
    }
    if (acceptedFiles.length === 0) return;

    setUploading(true);
    const uploaded: string[] = [];
    const progress = toast({ title: "در حال بارگذاری...", description: `${acceptedFiles.length} فایل` });

    try {
      for (const file of acceptedFiles) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        if (res.ok && data.url) {
          uploaded.push(data.url);
        } else {
          toast({
            title: `بارگذاری «${file.name}» ناموفق بود`,
            description: data.error ?? "خطایی رخ داد؛ لطفاً دوباره تلاش کنید",
            variant: "destructive",
          });
        }
      }

      if (uploaded.length > 0) {
        onChange([...images, ...uploaded]);
        progress.update({
          title: "تصاویر با موفقیت بارگذاری شدند",
          description: undefined,
        });
      } else {
        progress.dismiss();
      }
    } catch {
      progress.update({
        title: "بارگذاری ناموفق بود",
        description: "ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((url, index) => (
          <div
            key={`${url}-${index}`}
            className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-white"
          >
            <ProductImage
              src={url}
              alt={`تصویر ${index + 1}`}
              sizes="(max-width: 640px) 33vw, 150px"
              fillContainer
            />
            {index === 0 && (
              <span className="absolute bottom-1 start-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                تصویر اصلی
              </span>
            )}
            <button
              type="button"
              onClick={() => removeAt(index)}
              aria-label={`حذف تصویر ${index + 1}`}
              className="absolute top-1 end-1 grid size-7 place-items-center rounded-full bg-background/90 text-destructive shadow-sm transition-colors hover:bg-brand-red-soft"
            >
              <Trash2 className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          aria-label="افزودن تصویر"
          className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-border bg-muted/40 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 hover:text-accent-foreground disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-5" aria-hidden />
          )}
          <span className="text-xs font-medium">
            {uploading ? "در حال بارگذاری..." : "افزودن تصویر"}
          </span>
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <p className="text-caption">
        فرمت‌های مجاز: JPG، PNG، WebP و GIF؛ حداکثر حجم هر تصویر ۴ مگابایت. تصویر اول به‌عنوان
        تصویر اصلی ثبت می‌شود.
      </p>
    </div>
  );
}
