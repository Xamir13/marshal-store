"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  UserRoundX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FaText } from "@/components/ui/rtl";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { EV_AUTH_UPDATED, dispatchEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

export interface AccountNavUser {
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
}

const LINKS = [
  { href: "/account", label: "پیشخوان", exact: true },
  { href: "/account/profile", label: "پروفایل من", exact: false },
  { href: "/account/cart", label: "سبد خرید", exact: false },
  { href: "/account/favorites", label: "علاقه‌مندی‌ها", exact: false },
  { href: "/account/requests", label: "درخواست‌های من", exact: false },
];

/**
 * Account navigation with two clearly separated account actions:
 *  - «خروج از حساب کاربری» ends the session only; the account, favorites,
 *    requests and support history all stay untouched and the customer can
 *    sign back in at any time.
 *  - «حذف حساب کاربری» is a separate, explicit, password-confirmed
 *    deactivation of the account — never part of the logout flow.
 */
export function AccountNav({ user }: { user: AccountNavUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  // Delete-account dialog state (fully independent from logout).
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isAdmin = user.role === "ADMIN";

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) throw new Error("logout failed");
      dispatchEvent(EV_AUTH_UPDATED);
      toast({ title: "از حساب خود خارج شدید", description: "حساب شما محفوظ ماند؛ هر زمان بخواهید می‌توانید دوباره وارد شوید." });
      router.replace("/");
      router.refresh();
    } catch {
      setLoggingOut(false);
      toast({
        title: "خطا در خروج از حساب",
        description: "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    }
  }

  function openDeleteDialog() {
    setDeletePassword("");
    setDeleteError(null);
    setDeleteOpen(true);
  }

  async function handleDeleteAccount() {
    if (deleting) return;
    if (!deletePassword) {
      setDeleteError("برای تأیید حذف حساب، رمز عبور خود را وارد کنید");
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error ?? "حذف حساب ناموفق بود؛ دوباره تلاش کنید");
        return;
      }
      setDeleteOpen(false);
      dispatchEvent(EV_AUTH_UPDATED);
      toast({
        title: "حساب کاربری شما حذف شد",
        description: "درخواست‌های ثبت‌شده شما نزد فروشگاه محفوظ می‌ماند.",
      });
      router.replace("/");
      router.refresh();
    } catch {
      setDeleteError("خطای شبکه؛ ارتباط با سرور برقرار نشد");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <nav
      aria-label="منوی حساب کاربری"
      className="rounded-xl border bg-card p-2 lg:p-3"
    >
      {/* Horizontal scrollable chips on phones; vertical list from lg up. */}
      <ul className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {LINKS.map(({ href, label, exact }) => {
          const active = exact
            ? pathname === href
            : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors lg:shrink",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                {/* Clean text-only RTL navigation: no icons, no icon
                    wrappers, no icon spacing — the Persian label reads RTL
                    and starts from the RIGHT edge. */}
                <FaText>{label}</FaText>
              </Link>
            </li>
          );
        })}

        {isAdmin && (
          <li>
            <Link
              href="/admin"
              className="flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground lg:shrink"
            >
              <FaText>پنل مدیریت</FaText>
            </Link>
          </li>
        )}
      </ul>

      {/* Account actions — logout and deletion are separate operations. */}
      <div className="mt-2 space-y-1 border-t pt-2 lg:mt-3 lg:pt-3">
        <Button
          variant="ghost"
          disabled={loggingOut || deleting}
          onClick={handleLogout}
          className="min-h-11 w-full justify-start px-3 text-sm font-medium text-muted-foreground hover:bg-brand-red-soft hover:text-brand-red"
        >
          {loggingOut ? "در حال خروج..." : "خروج از حساب کاربری"}
        </Button>

        {!isAdmin && (
          <Button
            variant="ghost"
            onClick={openDeleteDialog}
            disabled={loggingOut || deleting}
            className="min-h-11 w-full justify-start px-3 text-sm font-medium text-muted-foreground hover:bg-brand-red-soft hover:text-brand-red"
          >
            حذف حساب کاربری
          </Button>
        )}
      </div>

      {/* Delete-account confirmation — explicitly different from logout. */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle className="flex items-center gap-2 text-brand-red">
              <UserRoundX className="size-5 shrink-0" aria-hidden />
              حذف حساب کاربری
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-start leading-7">
                <p>
                  این عملیات با <span className="font-bold text-foreground">«خروج از حساب کاربری»</span> کاملاً متفاوت است:
                </p>
                <ul className="space-y-1.5 rounded-lg bg-muted p-3 text-[13px] text-foreground/90">
                  <li className="flex gap-2">
                    <span aria-hidden>•</span>
                    <span>
                      <span className="font-bold">خروج از حساب:</span> فقط نشست فعلی پایان می‌یابد؛ حساب و اطلاعات شما کاملاً محفوظ می‌ماند و هر زمان می‌توانید دوباره وارد شوید.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span aria-hidden>•</span>
                    <span>
                      <span className="font-bold">حذف حساب:</span> حساب شما غیرفعال و اطلاعات شخصی آن ناشناس می‌شود و <span className="font-bold">امکان بازگشت با این شماره موبایل وجود نخواهد داشت</span>.
                    </span>
                  </li>
                </ul>
                <p className="text-[13px]">
                  درخواست‌های خرید، درخواست‌های تماس و گفتگوهای پشتیبانی شما برای پیگیری‌های فروشگاه به‌صورت ناشناس حفظ می‌شوند. علاقه‌مندی‌ها و سبد خرید حذف خواهند شد.
                </p>
                <p className="text-[13px] font-bold text-foreground">
                  برای تأیید هویت و انجام حذف، رمز عبور فعلی خود را وارد کنید:
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="delete-account-password">رمز عبور فعلی</Label>
            <Input
              id="delete-account-password"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="••••••••"
              className="text-left"
              aria-invalid={Boolean(deleteError)}
              disabled={deleting}
            />
            {deleteError && (
              <p role="alert" className="text-caption text-brand-red">
                {deleteError}
              </p>
            )}
          </div>

          <AlertDialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <AlertDialogCancel disabled={deleting} className="mt-0 sm:mt-0">
              انصراف
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting || deletePassword.length === 0}
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the API answers
                void handleDeleteAccount();
              }}
              className="bg-brand-red text-white hover:bg-brand-red/90 focus-visible:ring-brand-red"
            >
              {deleting ? "در حال حذف..." : "حذف حساب کاربری"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </nav>
  );
}
