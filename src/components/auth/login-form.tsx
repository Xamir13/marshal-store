"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EV_AUTH_UPDATED, dispatchEvent } from "@/lib/events";

function safePath(value?: string | null): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const target = safePath(next) ?? "/account";
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ phone: "", password: "" });

  const set = (key: "phone" | "password", value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setFormError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(data.fields ?? {});
        setFormError(data.error ?? "ورود به حساب ناموفق بود؛ دوباره تلاش کنید");
        return;
      }
      dispatchEvent(EV_AUTH_UPDATED, data.user);
      router.refresh();
      router.replace(data.user?.role === "ADMIN" ? "/admin" : target);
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

      <div className="space-y-1.5">
        <Label htmlFor="login-phone">شماره موبایل</Label>
        <Input
          id="login-phone"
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
        <Label htmlFor="login-password">رمز عبور</Label>
        <Input
          id="login-password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          placeholder="••••••••"
          className="text-left"
          aria-invalid={Boolean(fieldErrors.password)}
          required
        />
        {fieldErrors.password && (
          <p className="text-caption text-brand-red">{fieldErrors.password}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogIn className="size-4" aria-hidden />}
        {pending ? "در حال ورود..." : "ورود به حساب"}
      </Button>

      <p className="flex items-center justify-center gap-1 text-center text-helper">
        حساب کاربری ندارید؟
        <Link
          href={safePath(next) ? `/register?next=${encodeURIComponent(safePath(next) as string)}` : "/register"}
          className="font-bold text-primary hover:underline"
        >
          ثبت‌نام کنید
        </Link>
      </p>

      <p className="flex items-center justify-center gap-1.5 rounded-lg bg-muted px-3 py-2 text-caption">
        <KeyRound className="size-3.5" aria-hidden />
        اطلاعات ورود شما فقط برای همین فروشگاه استفاده می‌شود.
      </p>
    </form>
  );
}
