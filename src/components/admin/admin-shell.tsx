"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { Logo } from "@/components/site/logo";
import { PushNotificationSetup } from "@/components/notifications/push-notification-setup";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { FaText } from "@/components/ui/rtl";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

/**
 * Dedicated administrator navigation — store management only. The customer
 * dashboard sections (favorites, cart, purchase history, profile widgets)
 * deliberately do not exist here; admin routes are a completely separate
 * layout with server-side role enforcement.
 */
const NAV_GROUPS: NavGroup[] = [
  {
    title: "مدیریت فروشگاه",
    items: [
      { href: "/admin", label: "نمای کلی" },
      { href: "/admin/products", label: "مدیریت محصولات" },
      { href: "/admin/categories", label: "مدیریت دسته‌بندی‌ها" },
      { href: "/admin/brands", label: "مدیریت برندها" },
    ],
  },
  {
    title: "تصاویر و رسانه",
    items: [
      { href: "/admin/banners", label: "مدیریت بنرها" },
      { href: "/admin/stories", label: "مدیریت استوری‌ها" },
      { href: "/admin/videos", label: "مدیریت ویدیوها" },
    ],
  },
  {
    title: "محتوا و بازاریابی",
    items: [
      { href: "/admin/buying-guides", label: "مدیریت راهنماهای خرید" },
      { href: "/admin/promotions", label: "بخش‌های ویژه" },
      { href: "/admin/announcements", label: "نوار تبلیغاتی" },
    ],
  },
  {
    title: "مشتریان و درخواست‌ها",
    items: [
      { href: "/admin/customers", label: "مدیریت مشتریان" },
      { href: "/admin/contact-requests", label: "درخواست‌های تماس" },
      { href: "/admin/purchase-inquiries", label: "درخواست‌های خرید" },
      { href: "/admin/support", label: "مدیریت پشتیبانی" },
    ],
  },
  {
    title: "تنظیمات",
    items: [
      { href: "/admin/settings", label: "تنظیمات سایت" },
    ],
  },
];

function isItemActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

/** Sidebar footer actions (view site + logout), shared by desktop and mobile. */
function SidebarFooterActions({ onNavigate }: { onNavigate?: () => void }) {
  const { toast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/admin/login";
    } catch {
      toast({
        title: "خروج ناموفق بود",
        description: "لطفاً دوباره تلاش کنید.",
        variant: "destructive",
      });
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-1 p-3">
      <Separator className="mb-2" />
      <Link
        href="/"
        onClick={onNavigate}
        className="block rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <FaText>مشاهده سایت</FaText>
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        aria-label="خروج از پنل مدیریت"
        className="block w-full rounded-lg px-3 py-2 text-start text-sm font-medium text-destructive transition-colors hover:bg-brand-red-soft disabled:opacity-60"
      >
        <FaText>{loggingOut ? "در حال خروج..." : "خروج از پنل"}</FaText>
      </button>
    </div>
  );
}

/** Brand block at the top of the sidebar. */
function SidebarBrand() {
  return (
    <div className="flex items-center gap-2.5 px-5 py-4">
      <Logo />
      <span className="ms-auto rounded-md bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
        پنل مدیریت
      </span>
    </div>
  );
}

function SidebarNav({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="منوی پنل مدیریت" className="flex-1 space-y-3 overflow-y-auto blue-home-scrollbar px-3 py-2">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="px-3 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground/70">
            {group.title}
          </p>
          <ul className="space-y-1">
            {group.items.map((item) => {
              const active = isItemActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:bg-accent/70 hover:text-accent-foreground"
                    )}
                  >
                    {/* Clean text-only RTL navigation: no icons, no icon
                        wrappers, no icon spacing — the Persian label reads
                        RTL and starts from the RIGHT edge. */}
                    <FaText>{item.label}</FaText>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/**
 * Dashboard chrome for the admin panel: fixed start-side (right in RTL)
 * sidebar on desktop, top bar + drawer on mobile.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-muted/40">
      {/* Desktop sidebar (start side in RTL) */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-64 flex-col border-l border-sidebar-border bg-sidebar lg:flex">
        <SidebarBrand />
        <Separator />
        <SidebarNav pathname={pathname} />
        <SidebarFooterActions />
      </aside>

      {/* Content column */}
      <div className="flex min-h-dvh flex-col lg:ms-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" aria-label="باز کردن منوی پنل مدیریت">
                <Menu className="size-5" aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-72 flex-col gap-0 p-0">
              <SheetHeader className="border-b border-border p-0">
                <SheetTitle className="sr-only">منوی پنل مدیریت</SheetTitle>
                <SidebarBrand />
              </SheetHeader>
              <SidebarNav pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              <SidebarFooterActions onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2">
            <Logo compact />
            <span className="text-sm font-semibold">پنل مدیریت</span>
          </div>
        </header>

        <div className="px-4 pt-3 md:px-6">
          <PushNotificationSetup />
        </div>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
