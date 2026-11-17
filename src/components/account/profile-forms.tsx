"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, KeyRound, Phone, Save, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { faDateTime } from "@/lib/format";

export interface ProfileFormsUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  createdAt: string;
}

type FieldErrors = Record<string, string>;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-xs font-medium text-brand-red" role="alert">
      {message}
    </p>
  );
}

/** Personal info + password change forms (both guarded by current password). */
export function ProfileForms({ user }: { user: ProfileFormsUser }) {
  const router = useRouter();
  const { toast } = useToast();

  // --- Personal info form state ---
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(user.phone);
  const [profilePassword, setProfilePassword] = useState("");
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);

  // --- Password form state ---
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordErrors, setPasswordErrors] = useState<FieldErrors>({});
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (savingProfile) return;
    setProfileErrors({});
    setSavingProfile(true);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone, currentPassword: profilePassword }),
      });
      const data = (await res.json()) as {
        user?: { firstName: string; lastName: string; phone: string };
        error?: string;
        fields?: FieldErrors;
      };

      if (!res.ok) {
        if (data.fields) setProfileErrors(data.fields);
        toast({
          title: "خطا در ذخیره اطلاعات",
          description: data.error ?? "لطفاً اطلاعات ورودی را بررسی کنید",
          variant: "destructive",
        });
        return;
      }

      if (data.user) {
        setFirstName(data.user.firstName);
        setLastName(data.user.lastName);
        setPhone(data.user.phone);
      }
      setProfilePassword("");
      toast({ title: "اطلاعات حساب با موفقیت به‌روزرسانی شد" });
      router.refresh();
    } catch {
      toast({
        title: "خطا در ذخیره اطلاعات",
        description: "اتصال برقرار نشد؛ لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (savingPassword) return;

    const errors: FieldErrors = {};
    if (newPassword.length < 8 || !/[a-zA-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
      errors.newPassword = "رمز عبور جدید باید حداقل ۸ کاراکتر و شامل حرف و عدد باشد";
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = "تکرار رمز عبور با رمز عبور جدید یکسان نیست";
    }
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setPasswordErrors({});
    setSavingPassword(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await res.json()) as { success?: boolean; error?: string; fields?: FieldErrors };

      if (!res.ok) {
        if (data.fields) setPasswordErrors(data.fields);
        toast({
          title: "خطا در تغییر رمز عبور",
          description: data.error ?? "لطفاً اطلاعات ورودی را بررسی کنید",
          variant: "destructive",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "رمز عبور با موفقیت تغییر کرد" });
      router.refresh();
    } catch {
      toast({
        title: "خطا در تغییر رمز عبور",
        description: "اتصال برقرار نشد؛ لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Personal info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserRound className="size-4 text-primary" aria-hidden />
            اطلاعات شخصی
          </CardTitle>
          <CardDescription>نام، نام خانوادگی و شماره موبایل حساب خود را ویرایش کنید.</CardDescription>
        </CardHeader>
        <CardContent className="px-6">
          <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="firstName">نام</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="نام خود را وارد کنید"
                  aria-invalid={Boolean(profileErrors.firstName)}
                  required
                />
                <FieldError message={profileErrors.firstName} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">نام خانوادگی</Label>
                <Input
                  id="lastName"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="نام خانوادگی خود را وارد کنید"
                  aria-invalid={Boolean(profileErrors.lastName)}
                  required
                />
                <FieldError message={profileErrors.lastName} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">شماره موبایل</Label>
              <Input
                id="phone"
                dir="ltr"
                inputMode="tel"
                className="text-start"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxxx"
                aria-invalid={Boolean(profileErrors.phone)}
                required
              />
              <FieldError message={profileErrors.phone} />
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="profilePassword">رمز عبور فعلی</Label>
              <Input
                id="profilePassword"
                dir="ltr"
                type="password"
                className="text-start"
                value={profilePassword}
                onChange={(e) => setProfilePassword(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(profileErrors.currentPassword)}
                required
              />
              <p className="text-xs text-muted-foreground">
                برای تأیید تغییرات، رمز عبور فعلی لازم است
              </p>
              <FieldError message={profileErrors.currentPassword} />
            </div>

            <Button type="submit" disabled={savingProfile} className="min-h-11 w-full sm:w-auto">
              <Save aria-hidden />
              {savingProfile ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-primary" aria-hidden />
            تغییر رمز عبور
          </CardTitle>
          <CardDescription>
            رمز عبور باید حداقل ۸ کاراکتر باشد و ترکیبی از حرف و عدد داشته باشد.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6">
          <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="currentPassword">رمز عبور فعلی</Label>
              <Input
                id="currentPassword"
                dir="ltr"
                type="password"
                className="text-start"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(passwordErrors.currentPassword)}
                required
              />
              <FieldError message={passwordErrors.currentPassword} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword">رمز عبور جدید</Label>
              <Input
                id="newPassword"
                dir="ltr"
                type="password"
                className="text-start"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(passwordErrors.newPassword)}
                required
              />
              <p className="text-xs text-muted-foreground">
                حداقل ۸ کاراکتر، شامل حرف و عدد
              </p>
              <FieldError message={passwordErrors.newPassword} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">تکرار رمز عبور جدید</Label>
              <Input
                id="confirmPassword"
                dir="ltr"
                type="password"
                className="text-start"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(passwordErrors.confirmPassword)}
                required
              />
              <FieldError message={passwordErrors.confirmPassword} />
            </div>

            <Button type="submit" disabled={savingPassword} className="min-h-11 w-full sm:w-auto">
              <KeyRound aria-hidden />
              {savingPassword ? "در حال تغییر..." : "تغییر رمز عبور"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Account meta */}
      <Card className="border-dashed">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Phone className="size-4 shrink-0" aria-hidden />
            شماره تماس حساب:
            <span dir="ltr" className="font-bold text-foreground">
              {user.phone}
            </span>
          </p>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="size-4 shrink-0" aria-hidden />
            عضویت از {faDateTime(user.createdAt)}
          </p>
          <Badge variant="outline" className="w-fit">
            {user.role === "ADMIN" ? "مدیر فروشگاه" : "حساب مشتری"}
          </Badge>
        </CardContent>
      </Card>
    </div>
  );
}
