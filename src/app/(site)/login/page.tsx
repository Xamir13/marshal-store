import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/site/logo";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "ورود به حساب" };

export default async function LoginPage({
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
          <h1 className="text-card-title">ورود به حساب کاربری</h1>
          <p className="text-center text-caption">
            برای استعلام قیمت، ثبت درخواست خرید و پیگیری سفارش‌ها وارد شوید.
          </p>
        </div>
        <CardContent className="p-6">
          <LoginForm next={next} />
        </CardContent>
      </Card>
    </div>
  );
}
