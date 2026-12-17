import type { Metadata } from "next";
import { MapPin, PhoneCall } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { StoreAdvantages } from "@/components/site/store-advantages";
import { ContactDialog } from "@/components/site/floating-contact";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "درباره فروشگاه بلو هوم",
  description:
    "با فروشگاه بلو هوم، خدمات، رویکرد فروش و راه‌های دریافت مشاوره و استعلام قیمت لوازم خانگی و الکترونیکی آشنا شوید.",
  alternates: { canonical: "/about" },
};

const FALLBACK_ABOUT =
  "فروشگاه بلو هوم فروشنده لوازم خانگی و کالاهای الکترونیک است؛ هدف ما انتخاب آسان، اطلاعات شفاف و پاسخ‌گویی سریع به شماست.";

export default async function AboutPage() {
  const settings = await getSiteSettings();
  const paragraphs = (settings.aboutUs ?? "")
    .split("\n")
    .map((p) => p.trim())
    .filter(Boolean);
  const content = paragraphs.length > 0 ? paragraphs : [FALLBACK_ABOUT];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
      <header className="mb-8">
        <h1 className="text-page-title">درباره ما</h1>
        <p className="mt-2 text-helper">
          آشنایی با فروشگاه بلو هوم و تلاش ما برای خریدی ساده و مطمئن
        </p>
      </header>

      <Card>
        <CardContent className="space-y-4 px-5 leading-8 text-foreground/90 sm:px-6">
          {content.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </CardContent>
      </Card>

      <section aria-label="مزایای فروشگاه" className="mt-10">
        <h2 className="text-section-title mb-5">چرا فروشگاه بلو هوم؟</h2>
        <StoreAdvantages />
      </section>

      <section aria-label="راه ارتباطی با فروشگاه" className="mt-10">
        <Card className="bg-brand-blue-soft">
          <CardContent className="px-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex-1 space-y-3">
                <h2 className="text-card-title text-accent-foreground">
                  سوالی دارید؟ با ما تماس بگیرید
                </h2>
                <div className="space-y-2 text-sm text-accent-foreground">
                  {settings.contactPhone && (
                    <p className="flex items-center gap-2">
                      <PhoneCall className="size-4 shrink-0" aria-hidden />
                      <span>تلفن فروشگاه:</span>
                      <a
                        href={`tel:${settings.contactPhone}`}
                        dir="ltr"
                        className="font-bold hover:underline"
                        aria-label={`تماس تلفنی با شماره ${settings.contactPhone}`}
                      >
                        {settings.contactPhone}
                      </a>
                    </p>
                  )}
                  {settings.address && (
                    <p className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" aria-hidden />
                      <span>نشانی:</span>
                      <span>{settings.address}</span>
                    </p>
                  )}
                </div>
                <p className="text-caption leading-6">
                  کارشناسان فروشگاه در ساعات کاری پاسخ‌گوی سؤالات شما درباره کالاها، گارانتی و شرایط ارسال هستند.
                </p>
              </div>
              <ContactDialog
                trigger={
                  <Button size="lg" className="bg-brand-red text-white hover:bg-brand-red/90">
                    <PhoneCall className="size-4" aria-hidden />
                    ثبت درخواست تماس
                  </Button>
                }
              />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
