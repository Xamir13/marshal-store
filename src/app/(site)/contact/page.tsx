import type { Metadata } from "next";
import Link from "next/link";
import {
  AtSign,
  ChevronLeft,
  Store,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  PhoneCall,
  PlayCircle,
  Search,
  Send,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getSiteSettings, getSocialLinks } from "@/lib/settings";
import { ContactDialog } from "@/components/site/floating-contact";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { WebsiteBrandIcon } from "@/components/site/website-brand-icon";

export const metadata: Metadata = {
  title: "تماس با ما",
  description:
    "راه‌های ارتباط با فروشگاه مارشال برای استعلام قیمت، مشاوره خرید و پیگیری درخواست‌ها.",
  alternates: { canonical: "/contact" },
};

const PLATFORM_ICONS: Record<string, LucideIcon> = {
  instagram: Instagram,
  telegram: Send,
  whatsapp: MessageCircle,
  aparat: PlayCircle,
  eitaa: Send,
};

const PLATFORM_LABELS: Record<string, string> = {
  instagram: "اینستاگرام",
  telegram: "تلگرام",
  whatsapp: "واتس‌اپ",
  aparat: "آپارات",
  eitaa: "ایتا",
  website: "وب‌سایت",
  site: "وب‌سایت",
};

function platformIcon(platform: string): LucideIcon {
  return PLATFORM_ICONS[platform.trim().toLowerCase()] ?? Store;
}

function platformLabel(platform: string): string {
  return PLATFORM_LABELS[platform.trim().toLowerCase()] ?? platform;
}

export default async function ContactPage() {
  const [settings, socialLinks] = await Promise.all([
    getSiteSettings(),
    getSocialLinks(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      <header className="mb-8 space-y-2">
        <h1 className="text-page-title">تماس با ما</h1>
        <p className="text-helper">
          برای استعلام قیمت، مشاوره خرید و پیگیری درخواست‌ها با فروشگاه مارشال در ارتباط باشید.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-5 px-5 sm:px-6">
            <h2 className="text-card-title">اطلاعات تماس</h2>

            {settings.contactPhone ? (
              <a
                href={`tel:${settings.contactPhone}`}
                aria-label={`تماس تلفنی با شماره ${settings.contactPhone}`}
                className="flex items-center gap-4 rounded-xl border p-4 transition-colors hover:bg-accent"
              >
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary">
                  <PhoneCall className="size-6" aria-hidden />
                </span>
                <span>
                  <span className="block text-caption">تلفن فروشگاه</span>
                  <span dir="ltr" className="block text-lg font-black text-primary">
                    {settings.contactPhone}
                  </span>
                </span>
              </a>
            ) : (
              <p className="rounded-xl bg-muted px-4 py-3 text-helper">
                شماره تلفن فروشگاه به‌زودی در این بخش قرار می‌گیرد؛ تا آن زمان از فرم درخواست تماس استفاده کنید.
              </p>
            )}

            {settings.address && (
              <p className="flex items-start gap-3 rounded-xl border p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary">
                  <MapPin className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-caption">نشانی فروشگاه</span>
                  <span className="mt-1 block leading-7">{settings.address}</span>
                </span>
              </p>
            )}

            {settings.email && (
              <p className="flex items-start gap-3 rounded-xl border p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-blue-soft text-primary">
                  <Mail className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block text-caption">پست الکترونیک</span>
                  <a
                    href={`mailto:${settings.email}`}
                    dir="ltr"
                    className="mt-1 block font-bold text-primary hover:underline"
                    aria-label={`ارسال ایمیل به ${settings.email}`}
                  >
                    {settings.email}
                  </a>
                </span>
              </p>
            )}

            <Separator />

            <div>
              <h3 className="mb-3 text-sm font-bold">فروشگاه در فضای مجازی</h3>
              {socialLinks.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {socialLinks.map((link) => {
                    const normalizedPlatform = link.platform.trim().toLowerCase();
                    const isWebsite = normalizedPlatform === "website" || normalizedPlatform === "site";
                    const Icon = platformIcon(link.platform);
                    const label = platformLabel(link.platform);
                    return (
                      <li key={link.id}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`صفحه ${label} فروشگاه مارشال`}
                          className="flex items-center gap-2 rounded-full border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                        >
                          {isWebsite ? (
                            <WebsiteBrandIcon className="size-4 object-contain" />
                          ) : (
                            <Icon className="size-4 text-primary" aria-hidden />
                          )}
                          {label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-helper">
                  هنوز صفحه‌ای در شبکه‌های اجتماعی ثبت نشده است؛ به‌زودی دنبال‌کننده ما در پیام‌رسان‌ها نیز خواهید بود.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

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
