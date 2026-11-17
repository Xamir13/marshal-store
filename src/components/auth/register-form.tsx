"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleCheck, Loader2, ShieldCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EV_AUTH_UPDATED, dispatchEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

function safePath(value?: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const target = safePath(next) ?? "/account";
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [mismatch, setMismatch] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const set = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Live password strength checklist (min 8 chars + letter + number).
  const strength = useMemo(() => {
    const p = form.password;
    return {
      length: p.length >= 8,
      letter: /[a-zA-Z]/.test(p),
      number: /\d/.test(p),
    };
  }, [form.password]);
  const strengthOk = strength.length && strength.letter && strength.number;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (form.password !== form.confirmPassword) {
      setMismatch(true);
      return;
    }
    setMismatch(false);

    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fields ?? {});
        setFormError(data.error ?? "ثبت‌نام ناموفق بود؛ اطلاعات را بررسی کنید");
        return;
      }
      dispatchEvent(EV_AUTH_UPDATED, data.user);
      router.refresh();
      router.replace(target);
    } catch {
      setFormError("خطای شبکه؛ اتصال اینترنت خود را بررسی کنید");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {formError && (
        <p
          role="alert"
          className="rounded-lg bg-brand-red-soft px-3 py-2 text-center text-sm font-medium text-brand-red"
        >
          {formError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="reg-first">نام</Label>
          <Input
            id="reg-first"
            value={form.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            placeholder="مثلاً علی"
            aria-invalid={Boolean(fieldErrors.firstName)}
            required
          />
          {fieldErrors.firstName && (
            <p className="text-caption text-brand-red">{fieldErrors.firstName}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-last">نام خانوادگی</Label>
          <Input
            id="reg-last"
            value={form.lastName}
            onChange={(e) => set("lastName", e.target.value)}
            placeholder="مثلاً رضایی"
            aria-invalid={Boolean(fieldErrors.lastName)}
            required
          />
          {fieldErrors.lastName && (
            <p className="text-caption text-brand-red">{fieldErrors.lastName}</p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-phone">شماره موبایل</Label>
        <Input
          id="reg-phone"
          dir="ltr"
          inputMode="numeric"
          autoComplete="tel"
          value={form.phone}
          onChange={(e) => set("phone", e.target.value)}
          placeholder="09123456789"
          className="text-left"
          aria-invalid={Boolean(fieldErrors.phone)}
          required
        />
        {fieldErrors.phone && (
          <p className="text-caption text-brand-red">{fieldErrors.phone}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-password">رمز عبور</Label>
        <Input
          id="reg-password"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          placeholder="••••••••"
          className="text-left"
          aria-invalid={Boolean(fieldErrors.password)}
          required
        />
        {fieldErrors.password ? (
          <p className="text-caption text-brand-red">{fieldErrors.password}</p>
        ) : (
          <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1" aria-label="قوانین رمز عبور">
            <li
              className={cn(
                "flex items-center gap-1 text-caption",
                strength.length && "text-emerald-600"
              )}
            >
              <CircleCheck
                className={cn("size-3.5", !strength.length && "text-muted-foreground/40")}
                aria-hidden
              />
              حداقل ۸ کاراکتر
            </li>
            <li
              className={cn(
                "flex items-center gap-1 text-caption",
                strength.letter && "text-emerald-600"
              )}
            >
              <CircleCheck
                className={cn("size-3.5", !strength.letter && "text-muted-foreground/40")}
                aria-hidden
              />
              شامل حرف انگلیسی
            </li>
            <li
              className={cn(
                "flex items-center gap-1 text-caption",
                strength.number && "text-emerald-600"
              )}
            >
              <CircleCheck
                className={cn("size-3.5", !strength.number && "text-muted-foreground/40")}
                aria-hidden
              />
              شامل عدد
            </li>
          </ul>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reg-confirm">تکرار رمز عبور</Label>
        <Input
          id="reg-confirm"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => set("confirmPassword", e.target.value)}
          placeholder="••••••••"
          className="text-left"
          aria-invalid={Boolean(fieldErrors.confirmPassword) || mismatch}
          required
        />
        {(mismatch || fieldErrors.confirmPassword) && (
          <p className="text-caption text-brand-red">
            {fieldErrors.confirmPassword ?? "رمز عبور و تکرار آن یکسان نیستند"}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <UserPlus className="size-4" aria-hidden />
        )}
        {pending ? "در حال ثبت‌نام..." : "ایجاد حساب کاربری"}
      </Button>

      <p className="flex items-center justify-center gap-1 text-center text-helper">
        حساب کاربری دارید؟
        <Link
          href={safePath(next) ? `/login?next=${encodeURIComponent(safePath(next) as string)}` : "/login"}
          className="font-bold text-primary hover:underline"
        >
          وارد شوید
        </Link>
      </p>

      <p className="flex items-start justify-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-caption leading-6">
        <ShieldCheck className="mt-1 size-3.5 shrink-0" aria-hidden />
        رمز عبور شما به‌صورت رمزنگاری‌شده ذخیره می‌شود و در اختیار هیچ شخصی قرار نمی‌گیرد.
      </p>
    </form>
  );
}
