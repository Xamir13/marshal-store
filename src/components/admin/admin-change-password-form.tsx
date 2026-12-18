"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

type PasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type PasswordField = keyof PasswordValues;
type PasswordErrors = Partial<Record<PasswordField, string>>;

const INITIAL_VALUES: PasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const FIELDS: {
  key: PasswordField;
  label: string;
  autoComplete: string;
  visibilityKey: "current" | "next" | "confirm";
}[] = [
  {
    key: "currentPassword",
    label: "رمز عبور فعلی",
    autoComplete: "current-password",
    visibilityKey: "current",
  },
  {
    key: "newPassword",
    label: "رمز عبور جدید",
    autoComplete: "new-password",
    visibilityKey: "next",
  },
  {
    key: "confirmPassword",
    label: "تکرار رمز عبور جدید",
    autoComplete: "new-password",
    visibilityKey: "confirm",
  },
];

function validate(values: PasswordValues): PasswordErrors {
  const errors: PasswordErrors = {};

  if (!values.currentPassword.trim()) {
    errors.currentPassword = "رمز عبور فعلی را وارد کنید";
  }

  if (!values.newPassword) {
    errors.newPassword = "رمز عبور جدید را وارد کنید";
  } else if (values.newPassword.length < 8) {
    errors.newPassword = "رمز عبور باید حداقل ۸ کاراکتر باشد";
  } else if (values.newPassword.length > 72) {
    errors.newPassword = "رمز عبور حداکثر ۷۲ کاراکتر است";
  } else if (!/[a-zA-Z]/.test(values.newPassword)) {
    errors.newPassword = "رمز عبور باید حداقل شامل یک حرف انگلیسی باشد";
  } else if (!/\d/.test(values.newPassword)) {
    errors.newPassword = "رمز عبور باید حداقل شامل یک عدد باشد";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "تکرار رمز عبور جدید را وارد کنید";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "تکرار رمز عبور با رمز عبور جدید یکسان نیست";
  }

  return errors;
}

/** Lets an authenticated administrator change their own password. */
export function AdminChangePasswordForm() {
  const { toast } = useToast();
  const [values, setValues] = useState<PasswordValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [visible, setVisible] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [submitting, setSubmitting] = useState(false);

  function updateField(key: PasswordField, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setFormError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        fields?: PasswordErrors;
      };

      if (!response.ok) {
        if (data.fields) setErrors((previous) => ({ ...previous, ...data.fields }));
        setFormError(data.error ?? "تغییر رمز عبور ناموفق بود؛ لطفاً دوباره تلاش کنید");
        return;
      }

      setValues(INITIAL_VALUES);
      setErrors({});
      setVisible({ current: false, next: false, confirm: false });
      toast({
        title: "رمز عبور با موفقیت تغییر کرد",
        description: "نشست‌های قبلی حساب شما در دستگاه‌های دیگر باطل شدند.",
      });
    } catch {
      setFormError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
          <CardTitle>تغییر رمز عبور</CardTitle>
        </div>
        <CardDescription>
          برای تغییر رمز، ابتدا رمز فعلی خود را وارد کنید. رمز جدید باید حداقل ۸
          کاراکتر و شامل حروف انگلیسی و عدد باشد.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="max-w-2xl space-y-4">
          {FIELDS.map((field) => {
            const errorId = `${field.key}-error`;
            const isVisible = visible[field.visibilityKey];

            return (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={field.key}>{field.label}</Label>
                <div className="relative">
                  <Input
                    id={field.key}
                    type={isVisible ? "text" : "password"}
                    dir="ltr"
                    autoComplete={field.autoComplete}
                    value={values[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    aria-invalid={Boolean(errors[field.key])}
                    aria-describedby={errors[field.key] ? errorId : undefined}
                    className="pe-11"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVisible((previous) => ({
                        ...previous,
                        [field.visibilityKey]: !previous[field.visibilityKey],
                      }))
                    }
                    aria-label={isVisible ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                    className="absolute inset-y-0 end-2 my-auto grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {isVisible ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors[field.key] && (
                  <p id={errorId} className="text-xs text-destructive">
                    {errors[field.key]}
                  </p>
                )}
              </div>
            );
          })}

          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {formError}
            </p>
          )}

          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {submitting ? "در حال تغییر رمز..." : "ذخیره رمز عبور جدید"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
