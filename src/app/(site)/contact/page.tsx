import type { Metadata } from "next";
import Link from "next/link";
import {
  AtSign,
  ChevronLeft,
  MessageCircle,
  PhoneCall,
  Search,
  Send,
} from "lucide-react";
import { ContactDialog } from "@/components/site/floating-contact";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WebsiteBrandIcon } from "@/components/site/website-brand-icon";
import { ContactProfileCard } from "@/components/site/contact-profile-card";
import { BLUE_HOME_DESCRIPTION, BLUE_HOME_PHONE } from "@/lib/brand-copy";

export const metadata: Metadata = {
  title: "تماس با ما",
  description: BLUE_HOME_DESCRIPTION,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-page-title">تماس با ما</h1>
        <p className="text-helper">
          {BLUE_HOME_DESCRIPTION}
        </p>
        <a
          href={`tel:${BLUE_HOME_PHONE}`}
          dir="ltr"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <PhoneCall className="size-4" aria-hidden />
          {BLUE_HOME_PHONE}
        </a>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <ContactProfileCard />

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-4 px-5 sm:px-6">
              <h2 className="text-card-title">درخواست تماس بگیرید</h2>
              <p className="text-helper leading-7">
                فرم درخواست تماس را تکمیل کنید؛ پس از ثبت، کد پیگیری دریافت می‌کنید و کارشناسان فروشگاه در سریع‌ترین زمان با شما تماس می‌گیرند.
              </p>
              <ul className="space-y-2 text-sm leading-7 text-muted-foreground">
                <li className="flex items-start gap-2">
                  <AtSign className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                  موضوع درخواست و توضیح کامل نیازتان را بنویسید.
                </li>
                <li className="flex items-start gap-2">
                  <PhoneCall className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                  روش تماس مورد نظر (تلفنی یا پیام‌رسان) را انتخاب کنید.
                </li>
                <li className="flex items-start gap-2">
                  <MessageCircle className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                  پاسخ درخواست در بخش «درخواست‌های من» حساب شما ثبت می‌شود.
                </li>
              </ul>
              <ContactDialog
                trigger={
                  <Button size="lg" className="w-full sm:w-auto">
                    <Send className="size-4" aria-hidden />
                    ثبت درخواست تماس
                  </Button>
                }
              />
            </CardContent>
          </Card>

          <Card className="border-dashed bg-muted/40">
            <CardContent className="space-y-3 px-5 sm:px-6">
              <h2 className="text-card-title flex items-center gap-2">
                <Search className="size-5 text-primary" aria-hidden />
                پیگیری درخواست
              </h2>
              <p className="text-helper leading-7">
                پس از ثبت درخواست تماس یا درخواست خرید، وضعیت آن را با کد پیگیری می‌توانید از طریق حساب کاربری خود دنبال کنید:
                وارد حساب شوید و به بخش «درخواست‌های من» بروید تا وضعیت بررسی، پاسخ و بسته شدن هر درخواست را ببینید.
              </p>
              <Button variant="outline" asChild>
                <Link href="/login?next=%2Faccount">
                  <ChevronLeft className="size-4" aria-hidden />
                  ورود به حساب کاربری
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
