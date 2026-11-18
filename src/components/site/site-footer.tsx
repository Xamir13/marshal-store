import Link from "next/link";
import { Mail, MapPin, PhoneCall, PlayCircle, Send } from "lucide-react";
import { Instagram, MessageCircle, Store } from "lucide-react";
import { WebsiteBrandIcon } from "@/components/site/website-brand-icon";
import { Logo } from "@/components/site/logo";
import { getSiteSettings, getSocialLinks } from "@/lib/settings";

const SOCIAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  telegram: Send,
  whatsapp: MessageCircle,
  aparat: PlayCircle,
  website: WebsiteBrandIcon,
  site: WebsiteBrandIcon,
  email: Mail,
};

export async function SiteFooter() {
  const [settings, social] = await Promise.all([getSiteSettings(), getSocialLinks(true)]);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t bg-muted/50 pb-safe">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 md:grid-cols-3 md:gap-8 md:py-10">
        {/* Right column: brand + about */}
        <div className="space-y-4">
          <Logo />
          <p className="text-helper leading-7">
            {settings.footerText ||
              settings.aboutUs?.slice(0, 220) ||
              "فروشگاه مارشال؛ مرجع خرید لوازم خانگی و کالاهای الکترونیک با استعلام قیمت تلفنی و پشتیبانی حرفه‌ای."}
          </p>
        </div>

        {/* Center column: contact info */}
        <div className="space-y-3">
          <h2 className="text-card-title">اطلاعات تماس</h2>
          {settings.contactPhone && (
            <a
              href={`tel:${settings.contactPhone}`}
              dir="ltr"
              className="flex items-center gap-2 text-sm hover:text-primary"
            >
              <PhoneCall className="size-4 text-primary" />
              {settings.contactPhone}
            </a>
          )}
          {settings.address && (
            <p className="flex items-start gap-2 text-sm leading-7 text-muted-foreground">
              <MapPin className="mt-1 size-4 shrink-0 text-primary" />
              {settings.address}
            </p>
          )}
          {settings.email && (
            <a
              href={`mailto:${settings.email}`}
              dir="ltr"
              className="flex items-center gap-2 text-sm hover:text-primary"
            >
              <Mail className="size-4 text-primary" />
              {settings.email}
            </a>
          )}
          {!settings.contactPhone && !settings.address && !settings.email && (
            <p className="text-caption">اطلاعات تماس به‌زودی توسط فروشگاه تکمیل می‌شود.</p>
          )}
        </div>

        {/* Left column: social + quick links */}
        <div className="space-y-4">
          <h2 className="text-card-title">مارشال را دنبال کنید</h2>
          {social.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {social.map((link) => {
                const Icon = SOCIAL_ICONS[link.icon ?? ""] ?? SOCIAL_ICONS[link.platform] ?? Store;
                return (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={link.platform}
                      className="grid size-10 place-items-center rounded-full border bg-white text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <Icon className="size-5" />
                    </a>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-caption">شبکه‌های اجتماعی به‌زودی اضافه می‌شوند.</p>
          )}
          <nav aria-label="لینک‌های مفید" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/products" className="text-muted-foreground hover:text-primary">
              محصولات
            </Link>
            <Link href="/offers" className="text-muted-foreground hover:text-primary">
              پیشنهادهای ویژه
            </Link>
            <Link href="/buying-guide" className="text-muted-foreground hover:text-primary">
              راهنمای خرید
            </Link>
            <Link href="/contact" className="text-muted-foreground hover:text-primary">
              تماس با ما
            </Link>
          </nav>
        </div>
      </div>

      {/* Extra bottom padding keeps the copyright clear of the floating
          support widget (fixed bottom-right, h-14 + bottom-4). */}
      <div className="border-t py-4 pb-20 sm:pb-4">
        <p className="mx-auto max-w-7xl px-4 text-center text-caption">
          © {year} فروشگاه مارشال — تمامی حقوق محفوظ است.
        </p>
      </div>
    </footer>
  );
}
