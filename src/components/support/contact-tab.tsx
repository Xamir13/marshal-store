"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import type { SupportUserInfo } from "@/components/support/support-shared";

interface ProductOption {
  id: string;
  title: string;
}

interface ContactTabProps {
  user: SupportUserInfo;
}

interface ContactFormState {
  firstName: string;
  lastName: string;
  phone: string;
  subject: string;
  productId: string;
  message: string;
  contactMethod: "PHONE" | "MESSAGING_APP";
}

/**
 * «تماس با فروشگاه» tab — posts to the existing /api/contact-requests API.
 * Prefilled from the session user; product list offered as an optional pick.
 */
export function ContactTab({ user }: ContactTabProps) {
  const { toast } = useToast();
  const [form, setForm] = useState<ContactFormState>({
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    subject: "",
    productId: "",
    message: "",
    contactMethod: "PHONE",
  });
  const [products, setProducts] = useState<ProductOption[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ code: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/products?pageSize=48&sort=title", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!cancelled) {
          setProducts(
            (data?.items ?? [])
              .filter((p: ProductOption) => p && p.id && p.title)
              .map((p: ProductOption) => ({ id: p.id, title: p.title }))
          );
        }
      } catch {
        if (!cancelled) setProducts([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (key: keyof ContactFormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrors({});
    try {
      const res = await fetch("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          phone: form.phone,
          subject: form.subject,
          message: form.message,
          contactMethod: form.contactMethod,
          productId: form.productId || null,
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
      setForm((f) => ({ ...f, subject: "", productId: "", message: "" }));
      formRef.current?.reset();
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

  if (done) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <CheckCircle2 className="size-12 text-emerald-600" aria-hidden />
        <p className="text-base font-bold">درخواست شما با موفقیت ثبت شد</p>
        <p className="text-sm text-muted-foreground">
          کد پیگیری:{" "}
          <span className="font-bold text-foreground" dir="ltr">
            {done.code}
          </span>
        </p>
        <p className="max-w-xs text-caption">
          کارشناسان فروشگاه بلو هوم در سریع‌ترین زمان از طریق روش تماس انتخاب‌شده با شما در ارتباط
          خواهند بود.
        </p>
        <Button variant="outline" className="mt-2 min-h-11" onClick={() => setDone(null)}>
          ثبت درخواست جدید
        </Button>
      </div>
    );
  }

  return (
    <div className="blue-home-scrollbar min-h-0 flex-1 overflow-y-auto">
      <form ref={formRef} onSubmit={submit} className="space-y-4 p-4 pb-8" noValidate>
        <p className="text-caption">
          فرم زیر را تکمیل کنید؛ کارشناسان بلو هوم در سریع‌ترین زمان با شما تماس می‌گیرند.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sp-first">نام *</Label>
            <Input
              id="sp-first"
              value={form.firstName}
              onChange={(e) => set("firstName", e.target.value)}
              required
            />
            {errors.firstName && (
              <p className="text-caption text-brand-red">{errors.firstName}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-last">نام خانوادگی *</Label>
            <Input
              id="sp-last"
              value={form.lastName}
              onChange={(e) => set("lastName", e.target.value)}
              required
            />
            {errors.lastName && (
              <p className="text-caption text-brand-red">{errors.lastName}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sp-phone">شماره موبایل *</Label>
          <Input
            id="sp-phone"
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
          <Label htmlFor="sp-subject">موضوع درخواست *</Label>
          <Input
            id="sp-subject"
            value={form.subject}
            onChange={(e) => set("subject", e.target.value)}
            placeholder="مثلاً استعلام قیمت یخچال"
            required
          />
          {errors.subject && <p className="text-caption text-brand-red">{errors.subject}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sp-product">محصول مرتبط (اختیاری)</Label>
          {products === null ? (
            <div className="flex h-10 items-center gap-2 rounded-md border px-3 text-caption">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              در حال بارگذاری محصولات...
            </div>
          ) : (
            <select
              id="sp-product"
              value={form.productId}
              onChange={(e) => set("productId", e.target.value)}
              aria-label="انتخاب محصول مرتبط"
              className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <option value="">بدون محصول خاص</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sp-message">متن پیام *</Label>
          <Textarea
            id="sp-message"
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
              htmlFor="sp-method-phone"
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-blue-soft"
            >
              <RadioGroupItem value="PHONE" id="sp-method-phone" />
              تماس تلفنی
            </Label>
            <Label
              htmlFor="sp-method-app"
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand-blue-soft"
            >
              <RadioGroupItem value="MESSAGING_APP" id="sp-method-app" />
              پیام‌رسان
            </Label>
          </RadioGroup>
        </div>

        <Button type="submit" className="min-h-11 w-full" disabled={submitting}>
          {submitting ? "در حال ارسال..." : "ثبت درخواست"}
          <Send className="size-4" aria-hidden />
        </Button>
      </form>
    </div>
  );
}
