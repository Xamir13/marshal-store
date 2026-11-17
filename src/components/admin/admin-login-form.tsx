"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TriangleAlert } from "lucide-react";

interface LoginResponse {
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    role: string;
    mustChangePassword: boolean;
  };
  error?: string;
}

/** Admin credential form: validates, logs in and routes to the dashboard. */
export function AdminLoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!phone.trim()) {
      setError("شماره موبایل را وارد کنید");
      return;
    }
    if (!password.trim()) {
      setError("رمز عبور را وارد کنید");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as LoginResponse;

      if (!res.ok) {
        setError(data.error ?? "ورود ناموفق بود؛ لطفاً دوباره تلاش کنید");
        return;
      }

      const user = data.user;
      if (!user || user.role !== "ADMIN") {
        // The session must not linger for non-admin accounts.
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        setError("این حساب دسترسی مدیریتی ندارد");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && (
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="admin-phone">شماره موبایل</Label>
        <Input
          id="admin-phone"
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          placeholder="09xxxxxxxxx"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setError(null);
          }}
          className="text-start"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="admin-password">رمز عبور</Label>
        <Input
          id="admin-password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError(null);
          }}
        />
      </div>

      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {submitting ? "در حال ورود..." : "ورود به پنل مدیریت"}
      </Button>

      <Link
        href="/"
        className="flex items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowRight className="size-4" aria-hidden />
        <span>بازگشت به سایت</span>
      </Link>
    </form>
  );
}
