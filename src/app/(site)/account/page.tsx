import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  FileText,
  Heart,
  Info,
  ShoppingCart,
} from "lucide-react";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toFaDigits } from "@/lib/format";

export const metadata: Metadata = {
  title: "پیشخوان حساب",
};

/** Account overview: quick stats + shortcuts + quote-flow hint. */
export default async function AccountOverviewPage() {
  const user = await requirePageUser("/account");

  const [cartCount, favoritesCount, openInquiries, answeredContacts] =
    await Promise.all([
      db.cartItem.count({ where: { cart: { userId: user.id } } }),
      db.favorite.count({ where: { userId: user.id } }),
      db.purchaseInquiry.count({
        where: { userId: user.id, status: { in: ["NEW", "IN_PROGRESS"] } },
      }),
      db.contactRequest.count({
        where: { userId: user.id, status: "ANSWERED" },
      }),
    ]);

  const stats = [
    {
      label: "محصول در سبد خرید",
      value: cartCount,
      icon: ShoppingCart,
      href: "/account/cart",
    },
    {
      label: "علاقه‌مندی",
      value: favoritesCount,
      icon: Heart,
      href: "/account/favorites",
    },
    {
      label: "درخواست خرید در جریان",
      value: openInquiries,
      icon: FileText,
      href: "/account/requests",
    },
    {
      label: "درخواست تماس با پاسخ",
      value: answeredContacts,
      icon: CheckCircle2,
      href: "/account/requests",
    },
  ];

  return (
    <div className="space-y-6">
      <section aria-label="خلاصه وضعیت حساب">
        <h2 className="sr-only">خلاصه وضعیت حساب</h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, href }) => (
            <Link
              key={label}
              href={href}
              className="group rounded-xl border bg-card p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg sm:p-6"
            >
              <span className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-muted text-primary transition-colors group-hover:bg-brand-blue-soft">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-2xl font-bold sm:text-3xl">
                  {toFaDigits(value)}
                </span>
              </span>
              <p className="mt-3 text-sm font-medium text-muted-foreground">
                {label}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="دسترسی سریع">
        <h2 className="mb-4 text-base font-bold">دسترسی سریع</h2>
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          <Link
            href="/account/cart"
            className="group flex items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-all duration-300 hover:shadow-lg sm:p-6"
          >
            <div>
              <p className="font-bold">ادامه ثبت درخواست خرید</p>
              <p className="mt-1 text-helper">
                محصولات سبد خود را مرور و درخواست را ثبت کنید
              </p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-primary transition-colors group-hover:bg-brand-blue-soft">
              <ChevronLeft className="size-5" aria-hidden />
            </span>
          </Link>

          <Link
            href="/account/favorites"
            className="group flex items-center justify-between gap-3 rounded-xl border bg-card p-4 transition-all duration-300 hover:shadow-lg sm:p-6"
          >
            <div>
              <p className="font-bold">علاقه‌مندی‌های من</p>
              <p className="mt-1 text-helper">
                محصولات نشان‌گذاری‌شده با قلب را ببینید
              </p>
            </div>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-primary transition-colors group-hover:bg-brand-blue-soft">
              <ChevronLeft className="size-5" aria-hidden />
            </span>
          </Link>
        </div>
      </section>

      <Card className="border-dashed">
        <CardContent className="flex items-start gap-3 p-4 sm:p-6">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-accent-foreground">
            <Info className="size-4" aria-hidden />
          </span>
          <div>
            <p className="font-bold">نحوه ثبت درخواست خرید</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              قیمت‌ها فقط با تماس اعلام می‌شود؛ محصولات را به سبد اضافه کنید و
              درخواست خرید خود را ثبت کنید تا فروشگاه با شما تماس بگیرد.
            </p>
            <Button size="sm" asChild className="mt-3">
              <Link href="/products">مشاهده محصولات</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
