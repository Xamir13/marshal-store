import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/session";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { Logo } from "@/components/site/logo";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: { absolute: "ورود مدیر فروشگاه | بلو هوم" },
  robots: { index: false, follow: false },
};

/** Admin login screen — standalone (no dashboard shell). */
export default async function AdminLoginPage() {
  // Already-authenticated admins go straight to the dashboard.
  const user = await getCurrentUser();
  if (user && user.role === "ADMIN") {
    redirect("/admin");
  }

  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-b from-brand-blue-soft via-background to-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo />
          <h1 className="text-xl font-bold">ورود مدیر فروشگاه</h1>
          <p className="text-helper">پنل مدیریت فروشگاه بلو هوم</p>
        </div>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <AdminLoginForm />
          </CardContent>
        </Card>

        <p className="text-center text-caption">
          این بخش مخصوص مدیران فروشگاه است؛ برای خرید از صفحه اصلی سایت استفاده کنید.
        </p>
      </div>
    </div>
  );
}
