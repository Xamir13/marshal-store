"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { toast } from "@/hooks/use-toast";
import { Loader2, Pencil, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";

export type MediaAccept = "image" | "video" | "both";

export interface MediaUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  accept?: MediaAccept;
  label?: string;
  hint?: string;
}

const ACCEPT_ATTR: Record<MediaAccept, string> = {
  image: "image/jpeg,image/png,image/webp,image/gif",
  video: "video/mp4,video/webm,video/quicktime",
  both: "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime",
};

const LIMIT_HINT: Record<MediaAccept, string> = {
  image: "فرمت‌های مجاز: JPG، PNG، WebP و GIF؛ حداکثر حجم ۴ مگابایت",
  video: "فرمت‌های مجاز: MP4، WebM و MOV؛ حداکثر حجم ۴ مگابایت",
  both:
    "تصویر (JPG، PNG، WebP، GIF تا ۴ مگابایت) یا ویدیو (MP4، WebM، MOV تا ۴ مگابایت)",
};

/**
 * Reusable single-file media uploader with preview.
 * Uploads to /api/upload (multipart, field "file") and reports the URL back
 * through onChange. Pass accept="both" for mixed image/video fields.
 */
export function MediaUpload({
  value,
  onChange,
  accept = "image",
  label,
  hint,
}: MediaUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  function openPicker() {
    inputRef.current?.click();
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast({
        title: "حجم فایل زیاد است",
        description: "در حال حاضر حجم هر فایل حداکثر ۴ مگابایت است",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    const progress = toast({ title: "در حال بارگذاری...", description: file.name });
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };

      if (!res.ok || !data.url) {
        progress.update({
          title: "بارگذاری ناموفق بود",
          description: data.error ?? "خطایی رخ داد؛ لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }

      progress.update({ title: "فایل با موفقیت بارگذاری شد", description: undefined });
      onChange(data.url);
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
      {label && <span className="text-sm font-medium">{label}</span>}

      {value ? (
        <div className="space-y-2">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
            {accept === "video" ? (
              <video
                src={value}
                controls
                preload="metadata"
                className="size-full bg-black object-contain"
              >
                مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
              </video>
            ) : (
              <Image
                src={value}
                alt="پیش‌نمایش فایل"
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover"
               unoptimized />
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={openPicker}
              disabled={uploading}
            >
              <Pencil className="size-3.5" aria-hidden />
              تغییر
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:bg-brand-red-soft hover:text-destructive"
              onClick={() => onChange(null)}
              disabled={uploading}
              aria-label="حذف فایل"
            >
              <Trash2 className="size-3.5" aria-hidden />
              حذف
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          disabled={uploading}
          aria-label={label ? `بارگذاری ${label}` : "بارگذاری فایل"}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/40 px-4 py-6 text-muted-foreground transition-colors hover:border-primary/50 hover:bg-accent/50 hover:text-accent-foreground disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Upload className="size-5" aria-hidden />
          )}
          <span className="text-sm font-medium">
            {uploading ? "در حال بارگذاری..." : label ? `بارگذاری ${label}` : "بارگذاری فایل"}
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR[accept]}
        onChange={handleFileChange}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      <p className="text-caption">{hint ?? LIMIT_HINT[accept]}</p>
    </div>
  );
}
