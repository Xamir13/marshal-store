"use client";

import { useCallback, useEffect, useState } from "react";
import { Headset, PhoneCall, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SupportDrawer } from "@/components/support/support-drawer";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ContactDialogProps {
  trigger?: React.ReactNode;
  triggerClassName?: string;
  initialProduct?: { id: string; title: string } | null;
}

/**
 * Contact-seller modal (contact page, about page, product page).
 * Guests can submit; logged-in users get their request linked to the account.
 */
export function ContactDialog({
  trigger,
  triggerClassName,
  initialProduct = null,
}: ContactDialogProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ code: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    subject: initialProduct ? `استعلام درباره ${initialProduct.title}` : "",
    message: "",
    contactMethod: "PHONE" as "PHONE" | "MESSAGING_APP",
  });

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          productId: initialProduct?.id ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fields ?? {});
        toast({
          title: "خطا در ثبت درخواست",
          description: data.error ?? "لطفاً اطلاعات را بررسی و دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      setDone({ code: data.code });
      setForm((f) => ({ ...f, subject: "", message: "" }));
    } catch {
      toast({
        title: "خطای شبکه",
        description: "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) setTimeout(() => setDone(null), 300);
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <button
            aria-label="تماس با فروشگاه"
            className={cn(
              "flex h-13 items-center gap-2 rounded-full bg-brand-red px-5 py-3 text-sm font-bold text-white shadow-lg shadow-brand-red/30 transition-all hover:scale-105 hover:bg-brand-red/90",
              triggerClassName
            )}
          >
            <PhoneCall className="size-5" />
            <span className="hidden sm:inline">تماس با فروشگاه</span>
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>ثبت درخواست تماس</DialogTitle>
          <DialogDescription>
            فرم زیر را تکمیل کنید؛ کارشناسان فروشگاه بلو هوم در سریع‌ترین زمان با شما تماس می‌گیرند.
          </DialogDescription>
        </DialogHeader>

        {done ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
            <p className="text-base font-bold text-emerald-700">درخواست شما با موفقیت ثبت شد</p>
            <p className="mt-2 text-sm text-emerald-700">
              کد پیگیری: <span className="font-bold" dir="ltr">{done.code}</span>
            </p>
            <p className="mt-3 text-caption">پاسخ این درخواست در بخش «درخواست‌های من» حساب شما قابل مشاهده است.</p>
            <Button className="mt-4" variant="outline" onClick={() => setOpen(false)}>
              بستن
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            {initialProduct && (
              <div className="rounded-lg bg-brand-blue-soft px-3 py-2 text-sm text-accent-foreground">
                محصول مرتبط: <span className="font-bold">{initialProduct.title}</span>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ct-first">نام *</Label>
                <Input
                  id="ct-first"
                  value={form.firstName}
                  onChange={(e) => set("firstName", e.target.value)}
                  placeholder="مثلاً علی"
                  required
                />
                {errors.firstName && <p className="text-caption text-brand-red">{errors.firstName}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ct-last">نام خانوادگی *</Label>
                <Input
                  id="ct-last"
                  value={form.lastName}
                  onChange={(e) => set("lastName", e.target.value)}
                  placeholder="مثلاً رضایی"
                  required
                />
                {errors.lastName && <p className="text-caption text-brand-red">{errors.lastName}</p>}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct-phone">شماره موبایل *</Label>
              <Input
                id="ct-phone"
                dir="ltr"
                inputMode="numeric"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="09123456789"
                className="text-left"
                required
              />
              {errors.phone && <p className="text-caption text-brand-red">{errors.phone}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct-subject">موضوع درخواست *</Label>
              <Input
                id="ct-subject"
                value={form.subject}
                onChange={(e) => set("subject", e.target.value)}
                placeholder="مثلاً استعلام قیمت یخچال"
                required
              />
              {errors.subject && <p className="text-caption text-brand-red">{errors.subject}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ct-message">توضیحات *</Label>
              <Textarea
                id="ct-message"
                value={form.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder="درخواست خود را با جزئیات بنویسید..."
                rows={4}
                required
              />
              {errors.message && <p className="text-caption text-brand-red">{errors.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>روش تماس مورد نظر *</Label>
              <RadioGroup
                value={form.contactMethod}
                onValueChange={(v) => set("contactMethod", v)}
                className="grid grid-cols-2 gap-2"
              >
                <Label
                  htmlFor="method-phone"
                  className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-blue-soft"
                >
                  <RadioGroupItem value="PHONE" id="method-phone" />
                  تماس تلفنی
                </Label>
                <Label
                  htmlFor="method-app"
                  className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-blue-soft"
                >
                  <RadioGroupItem value="MESSAGING_APP" id="method-app" />
                  پیام‌رسان
                </Label>
              </RadioGroup>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "در حال ارسال..." : "ثبت درخواست"}
              <Send className="size-4" />
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * Floating support widget — a geometrically perfect circular button.
 *
 * Behavior contract:
 *  - Hovering produces subtle visual feedback only (label reveal / ring).
 *    It must NEVER open or expand the support panel.
 *  - The panel opens exclusively on an explicit click (desktop) or tap (mobile).
 *  - Collapsed state is a true circle: equal width/height, aspect-ratio 1/1,
 *    border-radius 50%, icon precisely centered.
 *  - Shows a pulsing dot when the support team has replied.
 */
export function FloatingContact() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [unread, setUnread] = useState(0);

  // Collapse the initial label after ~5s (once, no looping animations).
  useEffect(() => {
    const t = setTimeout(() => setExpanded(false), 5000);
    return () => clearTimeout(t);
  }, []);

  // Unread replies polling (30s, paused when tab hidden or drawer open).
  const refreshUnread = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) return;
    try {
      const res = await fetch("/api/support/conversation", { cache: "no-store" });
      if (!res.ok) {
        setUnread(0);
        return;
      }
      const data = await res.json();
      setUnread(typeof data?.unreadForUser === "number" ? data.unreadForUser : 0);
    } catch {
      // network hiccup: keep previous value
    }
  }, []);

  useEffect(() => {
    if (open) return; // the chat panel polls while open
    const initial = setTimeout(refreshUnread, 0); // async, avoids sync setState in effect
    const interval = setInterval(refreshUnread, 30000);
    const onVisible = () => {
      if (!document.hidden) refreshUnread();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [open, refreshUnread]);

  const handleDrawerOpenChange = useCallback(
    (v: boolean) => {
      setOpen(v);
      if (!v) void refreshUnread();
    },
    [refreshUnread]
  );

  return (
    <div className="fixed bottom-4 right-4 z-40 pb-safe" dir="rtl">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onBlur={() => setExpanded(false)}
        aria-label="مرکز پشتیبانی — برای باز کردن پنل پشتیبانی کلیک کنید"
        aria-expanded={open}
        aria-haspopup="dialog"
        /* Perfect circle when collapsed: fixed square box (w-14 + h-14) with
           aspect-ratio 1/1 and border-radius 50%. Hover only expands the
           label visually — the panel never opens without an explicit click. */
        className={cn(
          "group relative flex h-14 items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 outline-none transition-all duration-300 hover:bg-primary/95 hover:shadow-xl hover:shadow-primary/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-95",
          expanded ? "w-auto" : "aspect-square w-14"
        )}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-primary/0 transition-all duration-300 group-hover:ring-primary/35 group-focus-visible:ring-ring/60"
        />
        <span
          aria-hidden
          className={cn(
            "grid shrink-0 place-items-center",
            expanded ? "size-12 ms-3" : "size-14"
          )}
        >
          <Headset className="size-6" aria-hidden />
        </span>
        <span
          className={cn(
            "overflow-hidden whitespace-nowrap pe-4 text-sm font-bold transition-all duration-300",
            expanded ? "max-w-24 opacity-100" : "max-w-0 opacity-0"
          )}
        >
          پشتیبانی
        </span>
        {unread > 0 && (
          <span className="absolute -top-1 -end-1 flex size-4 items-center justify-center" aria-hidden>
            <span className="absolute inline-flex size-4 animate-ping rounded-full bg-brand-red opacity-60" />
            <span className="relative inline-flex size-3.5 rounded-full border-2 border-background bg-brand-red" />
          </span>
        )}
        {unread > 0 && <span className="sr-only">پاسخ جدید از پشتیبانی دارید</span>}
      </button>

      <SupportDrawer open={open} onOpenChange={handleDrawerOpenChange} onUnreadRefresh={refreshUnread} />
    </div>
  );
}
