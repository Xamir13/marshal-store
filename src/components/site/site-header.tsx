"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgePercent,
  ChevronLeft,
  Heart,
  Home,
  LayoutDashboard,
  Menu,
  Package,
  Phone,
  Search,
  ShoppingCart,
  Store,
  UserRound,
  X,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/site/logo";
import { ProductImage } from "@/components/shop/product-image";
import { FaText } from "@/components/ui/rtl";
import { EV_AUTH_UPDATED, EV_CART_UPDATED, EV_FAV_UPDATED, dispatchEvent } from "@/lib/events";
import type { HeaderUser } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/products", label: "محصولات", icon: Package },
  { href: "/categories", label: "دسته‌بندی‌ها", icon: LayoutGrid },
  { href: "/offers", label: "پیشنهاد ویژه", icon: BadgePercent },
  { href: "/brands", label: "برندها", icon: Store },
  { href: "/buying-guide", label: "راهنمای خرید", icon: BookOpen },
  { href: "/about", label: "درباره ما", icon: LayoutDashboard },
  { href: "/contact", label: "تماس با ما", icon: Phone },
];

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function shouldUseIconOnlyLogo(pathname: string): boolean {
  const iconOnlySections = [
    "/products",
    "/categories",
    "/offers",
    "/brands",
    "/buying-guide",
    "/about",
    "/contact",
  ];

  return pathname === "/" || iconOnlySections.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

interface SearchResults {
  products: { id: string; slug: string; title: string; mainImage: string | null; brandTitle: string | null; categoryTitle: string | null }[];
  categories: { id: string; slug: string; title: string }[];
  brands: { id: string; slug: string; title: string }[];
}

const EMPTY_RESULTS: SearchResults = { products: [], categories: [], brands: [] };

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const iconOnlyLogo = shouldUseIconOnlyLogo(pathname);
  const [user, setUser] = useState<HeaderUser | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>(EMPTY_RESULTS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadUser = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) setUser(data.user ?? null);
      } catch {
        if (!cancelled) setUser(null);
      }
    };
    loadUser();

    const loadCart = async () => {
      try {
        const res = await fetch("/api/cart", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) setCartCount(data.count ?? 0);
      } catch {
        /* ignore */
      }
    };
    loadCart();

    const onAuth = () => {
      loadUser();
      loadCart();
    };
    const onCart = (e: Event) => {
      const detail = (e as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") setCartCount(detail.count);
      else loadCart();
    };
    window.addEventListener(EV_AUTH_UPDATED, onAuth);
    window.addEventListener(EV_CART_UPDATED, onCart);
    window.addEventListener(EV_FAV_UPDATED, onAuth);
    return () => {
      cancelled = true;
      window.removeEventListener(EV_AUTH_UPDATED, onAuth);
      window.removeEventListener(EV_CART_UPDATED, onCart);
      window.removeEventListener(EV_FAV_UPDATED, onAuth);
    };
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const onQueryChange = (value: string) => {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setResults(EMPTY_RESULTS);
      setShowSuggestions(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(value.trim())}`);
        const data = (await res.json()) as SearchResults;
        setResults(data);
        setShowSuggestions(true);
      } catch {
        setResults(EMPTY_RESULTS);
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const submitSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setShowSuggestions(false);
    const q = query.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setUser(null);
      dispatchEvent(EV_AUTH_UPDATED);
      router.push("/");
      router.refresh();
    } catch {
      /* ignore */
    }
  };

  const hasSuggestions =
    results.products.length > 0 || results.categories.length > 0 || results.brands.length > 0;

  // The administrator never gets customer-oriented navigation: the header
  // hides cart/favorites shortcuts and the account menu links straight to
  // the dedicated admin panel (route separation is also enforced server-side).
  const isAdmin = user?.role === "ADMIN";

  return (
    <header className="sticky top-0 z-50 border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      {/* Row 1 */}
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:h-20 lg:gap-6">
        <Logo homeHeaderOnly={iconOnlyLogo} />

        {/* Desktop search */}
        <div ref={searchBoxRef} className="relative hidden flex-1 justify-center md:flex">
          <form onSubmit={submitSearch} className="relative w-full max-w-xl" role="search">
            <Input
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onFocus={() => hasSuggestions && setShowSuggestions(true)}
              placeholder="جستجوی محصول، دسته‌بندی و برند..."
              aria-label="جستجوی محصولات"
              className="h-11 rounded-full border-border bg-muted/60 pe-4 ps-11 text-sm focus-visible:ring-primary"
            />
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
          </form>

          {showSuggestions && (
            <div className="absolute top-12 w-full max-w-xl rounded-xl border bg-popover p-2 shadow-lg">
              {searching && results.products.length === 0 && (
                <p className="px-3 py-2 text-caption">در حال جستجو...</p>
              )}
              {!searching && !hasSuggestions && (
                <p className="px-3 py-2 text-caption">نتیجه‌ای یافت نشد</p>
              )}
              {results.products.length > 0 && (
                <div className="mb-1">
                  <p className="px-3 py-1 text-caption font-bold">محصولات</p>
                  {results.products.map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={() => setShowSuggestions(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent"
                    >
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-white">
                        <ProductImage src={p.mainImage} alt="" sizes="40px" compact fillContainer />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{p.title}</span>
                        <span className="block text-caption">
                          {[p.brandTitle, p.categoryTitle].filter(Boolean).join(" • ") || "محصول فروشگاه"}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
              {results.categories.length > 0 && (
                <div className="mb-1">
                  <p className="px-3 py-1 text-caption font-bold">دسته‌بندی‌ها</p>
                  {results.categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/categories/${c.slug}`}
                      onClick={() => setShowSuggestions(false)}
                      className="block rounded-lg px-3 py-1.5 text-sm hover:bg-accent"
                    >
                      {c.title}
                    </Link>
                  ))}
                </div>
              )}
              {results.brands.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-caption font-bold">برندها</p>
                  {results.brands.map((b) => (
                    <Link
                      key={b.id}
                      href={`/brands/${b.slug}`}
                      onClick={() => setShowSuggestions(false)}
                      className="block rounded-lg px-3 py-1.5 text-sm hover:bg-accent"
                    >
                      {b.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Left side actions */}
        <div className="ms-auto flex items-center gap-2 md:ms-0">
          {user ? (
            <>
              {!isAdmin && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="relative"
                    aria-label="سبد خرید"
                    asChild
                  >
                    <Link href="/account/cart">
                      <ShoppingCart className="size-5" />
                      {cartCount > 0 && (
                        <span className="absolute -top-0.5 -end-0.5 grid size-5 place-items-center rounded-full bg-brand-red text-[10px] font-bold text-white">
                          {cartCount > 9 ? "+۹" : cartCount}
                        </span>
                      )}
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" aria-label="علاقه‌مندی‌ها" asChild>
                    <Link href="/account/favorites">
                      <Heart className="size-5" />
                    </Link>
                  </Button>
                </>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 rounded-full" aria-label="منوی حساب کاربری">
                    <UserRound className="size-4" />
                    <span className="hidden max-w-28 truncate sm:inline">
                      {user.firstName}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                {/* Reference B layout: a clean, text-only RTL menu. No icons,
                    no icon wrappers, no icon spacing — the content inherits
                    the document's RTL direction, so every Persian label reads
                    RTL and the item text starts from the RIGHT edge. */}
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="text-right">
                    <FaText className="block">
                      {user.firstName} {user.lastName}
                    </FaText>
                    <span className="block text-caption font-normal" dir="ltr">
                      {user.phone}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isAdmin ? (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/admin">
                          <FaText className="w-full">پنل مدیریت</FaText>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/">
                          <FaText className="w-full">مشاهده فروشگاه</FaText>
                        </Link>
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/account">
                          <FaText className="w-full">پیشخوان حساب</FaText>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/account/cart">
                          <FaText className="w-full">سبد خرید</FaText>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/account/favorites">
                          <FaText className="w-full">علاقه‌مندی‌ها</FaText>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/account/requests">
                          <FaText className="w-full">درخواست‌های من</FaText>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/account/profile">
                          <FaText className="w-full">پروفایل</FaText>
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} variant="destructive">
                    <FaText className="w-full">خروج از حساب</FaText>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button variant="ghost" size="icon" className="relative" aria-label="سبد خرید" asChild>
                <Link href="/login?next=%2Faccount%2Fcart">
                  <ShoppingCart className="size-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-0.5 -end-0.5 grid size-5 place-items-center rounded-full bg-brand-red text-[10px] font-bold text-white">
                      {cartCount > 9 ? "+۹" : cartCount}
                    </span>
                  )}
                </Link>
              </Button>
              <Button variant="outline" className="rounded-full" asChild>
                <Link href="/login">ورود</Link>
              </Button>
              <Button className="hidden rounded-full sm:inline-flex" asChild>
                <Link href="/register">ثبت‌نام</Link>
              </Button>
            </>
          )}

          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="lg:hidden" aria-label="باز کردن منو">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" showCloseButton={false} className="w-72 overflow-y-auto">
              <SheetHeader className="p-4 pb-0">
                <SheetTitle className="flex items-center justify-between">
                  منوی فروشگاه
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="بستن منو"
                    onClick={() => setMobileOpen(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="منوی موبایل" className="flex flex-col gap-1 p-4">
                {NAV_ITEMS.map((item) => {
                  const active = isNavActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "hover:bg-accent"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="size-4.5" aria-hidden />
                        {item.label}
                      </span>
                      <ChevronLeft className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  );
                })}
                <div className="mt-4 border-t pt-4">
                  {user ? (
                    <>
                      {isAdmin ? (
                        <Link
                          href="/admin"
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent"
                        >
                          پنل مدیریت
                        </Link>
                      ) : (
                        <Link
                          href="/account"
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-accent"
                        >
                          حساب کاربری من
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          setMobileOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-brand-red hover:bg-brand-red-soft"
                      >
                        خروج از حساب
                      </button>
                    </>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" asChild onClick={() => setMobileOpen(false)}>
                        <Link href="/login">ورود</Link>
                      </Button>
                      <Button asChild onClick={() => setMobileOpen(false)}>
                        <Link href="/register">ثبت‌نام</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Mobile search row */}
      <div className="border-t px-4 py-2 md:hidden" ref={searchBoxRef}>
        <form onSubmit={submitSearch} className="relative" role="search">
          <Input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="جستجوی محصولات..."
            aria-label="جستجوی محصولات"
            className="h-10 rounded-full bg-muted/60 ps-10 text-sm"
          />
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
        </form>
        {showSuggestions && hasSuggestions && (
          <div className="absolute inset-x-4 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border bg-popover p-2 shadow-lg blue-home-scrollbar">
            {results.products.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.slug}`}
                onClick={() => setShowSuggestions(false)}
                className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent"
              >
                <span className="relative size-9 shrink-0 overflow-hidden rounded-md bg-white">
                  <ProductImage src={p.mainImage} alt="" sizes="36px" compact fillContainer />
                </span>
                <span className="truncate text-sm">{p.title}</span>
              </Link>
            ))}
            {results.categories.map((c) => (
              <Link
                key={c.id}
                href={`/categories/${c.slug}`}
                onClick={() => setShowSuggestions(false)}
                className="block rounded-lg px-3 py-1.5 text-sm hover:bg-accent"
              >
                دسته: {c.title}
              </Link>
            ))}
            {results.brands.map((b) => (
              <Link
                key={b.id}
                href={`/brands/${b.slug}`}
                onClick={() => setShowSuggestions(false)}
                className="block rounded-lg px-3 py-1.5 text-sm hover:bg-accent"
              >
                برند: {b.title}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Row 2 — desktop nav */}
      <nav
        aria-label="منوی اصلی"
        className="hidden border-t lg:block"
      >
        <div className="mx-auto flex h-11 max-w-7xl items-center gap-1 px-4">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                  active && "bg-accent text-accent-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
