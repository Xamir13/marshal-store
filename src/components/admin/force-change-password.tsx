"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";

import { Logo } from "@/components/site/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

interface FormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

/** Validates fields client-side; returns per-field Persian messages. */
function validate(values: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!values.currentPassword.trim()) {
    errors.currentPassword = "رمز عبور فعلی را وارد کنید";
  }
  if (!values.newPassword.trim()) {
    errors.newPassword = "رمز عبور جدید را وارد کنید";
  } else if (!PASSWORD_RULE.test(values.newPassword)) {
    errors.newPassword = "رمز عبور باید حداقل ۸ کارکتر و شامل حرف و عدد باشد";
  }
  if (!values.confirmPassword.trim()) {
    errors.confirmPassword = "تکرار رمز عبور جدید را وارد کنید";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "تکرار رمز عبور با رمز عبور جدید یکسان نیست";
  }
  return errors;
}

/**
 * Mandatory first-login password change screen. Rendered instead of the
 * dashboard shell while admin.mustChangePassword is true.
 */
export function ForceChangePassword({ audience = "admin" }: { audience?: "admin" | "customer" }) {
  const isCustomer = audience === "customer";
  const router = useRouter();
  const { toast } = useToast();
  const [values, setValues] = useState<FormState>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof FormState>(key: K, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const nextErrors = validate(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fields?: Partial<Record<keyof FormState, string>>;
      };

      if (!res.ok) {
        if (data.fields) setErrors((prev) => ({ ...prev, ...data.fields }));
        setFormError(data.error ?? "تغییر رمز عبور ناموفق بود؛ لطفاً دوباره تلاش کنید");
        return;
      }

      toast({
        title: "رمز عبور با موفقیت تغییر کرد",
        description: isCustomer ? "رمز موقت با موفقیت جایگزین شد." : "به پنل مدیریت خوش آمدید.",
      });
      router.refresh();
    } catch {
      setFormError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-muted px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2">
          <Logo />
          <p className="text-caption">{isCustomer ? "حساب کاربری فروشگاه بلو هوم" : "پنل مدیریت فروشگاه بلو هوم"}</p>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <h1 className="text-xl font-bold">{isCustomer ? "تغییر رمز موقت" : "تغییر رمز عبور اولیه"}</h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <Alert>
              <TriangleAlert aria-hidden />
              <AlertTitle>توجه</AlertTitle>
              <AlertDescription>
                {isCustomer
                  ? "مدیر فروشگاه برای حساب شما رمز موقت تعیین کرده است. برای ادامه استفاده از حساب، آن را به رمز شخصی خود تغییر دهید."
                  : "برای امنیت، لازم است رمز عبور اولیه مدیر را تغییر دهید."}
              </AlertDescription>
            </Alert>

            {formError && (
              <Alert variant="destructive">
                <TriangleAlert aria-hidden />
                <AlertTitle>خطا</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password">رمز عبور فعلی</Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showPasswords.current ? "text" : "password"}
                    dir="ltr"
                    autoComplete="current-password"
                    value={values.currentPassword}
                    onChange={(e) => update("currentPassword", e.target.value)}
                    aria-invalid={Boolean(errors.currentPassword)}
                    aria-describedby={errors.currentPassword ? "current-password-error" : undefined}
                    className="pe-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, current: !p.current }))}
                    aria-label={showPasswords.current ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute inset-y-0 end-2 my-auto grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPasswords.current ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
                {errors.currentPassword && (
                  <p id="current-password-error" className="text-xs text-destructive">
                    {errors.currentPassword}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">رمز عبور جدید</Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPasswords.next ? "text" : "password"}
                    dir="ltr"
                    autoComplete="new-password"
                    value={values.newPassword}
                    onChange={(e) => update("newPassword", e.target.value)}
                    aria-invalid={Boolean(errors.newPassword)}
                    aria-describedby={errors.newPassword ? "new-password-error" : undefined}
                    className="pe-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, next: !p.next }))}
                    aria-label={showPasswords.next ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute inset-y-0 end-2 my-auto grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPasswords.next ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
                <p id="new-password-hint" className="text-caption">
                  رمز عبور باید حداقل ۸ کارکتر بوده و شامل حرف و عدد باشد.
                </p>
                {errors.newPassword && (
                  <p id="new-password-error" className="text-xs text-destructive">
                    {errors.newPassword}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">تکرار رمز عبور جدید</Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showPasswords.confirm ? "text" : "password"}
                    dir="ltr"
                    autoComplete="new-password"
                    value={values.confirmPassword}
                    onChange={(e) => update("confirmPassword", e.target.value)}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={errors.confirmPassword ? "confirm-password-error" : undefined}
                    className="pe-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))}
                    aria-label={showPasswords.confirm ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute inset-y-0 end-2 my-auto grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPasswords.confirm ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="confirm-password-error" className="text-xs text-destructive">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              <Separator />

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {submitting ? "در حال ثبت..." : "ثبت رمز عبور جدید"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
