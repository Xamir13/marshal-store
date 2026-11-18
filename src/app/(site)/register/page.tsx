import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/site/logo";
import { RegisterForm } from "@/components/auth/register-form";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ثبت‌نام مشتری",
  robots: { index: false, follow: true },
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-10 sm:py-14">
      <Card className="overflow-hidden">
        <div className="flex flex-col items-center gap-3 border-b bg-muted/50 px-6 py-6">
          <Logo />
          <h1 className="text-card-title">ثبت‌نام مشتری</h1>
          <p className="text-center text-caption">
            با ساخت حساب کاربری، سبد خرید و علاقه‌مندی‌های شما ذخیره می‌شود.
          </p>
        </div>
        <CardContent className="p-6">
          <RegisterForm next={next} />
        </CardContent>
      </Card>
    </div>
  );
}
