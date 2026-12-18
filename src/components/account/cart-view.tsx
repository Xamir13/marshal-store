"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  Info,
  Minus,
  Plus,
  Send,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/shop/product-image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { JalaliDatePicker } from "@/components/account/jalali-date-picker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { EmptyState } from "@/components/shop/empty-state";
import { useToast } from "@/hooks/use-toast";
import { EV_CART_UPDATED, dispatchEvent } from "@/lib/events";
import { AVAILABILITY } from "@/lib/types";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

interface CartItemData {
  id: string;
  quantity: number;
  product: {
    id: string;
    slug: string;
    title: string;
    mainImage: string | null;
    availability: string;
    isOrderable: boolean;
    brandTitle: string | null;
  };
}

interface CartData {
  id: string | null;
  items: CartItemData[];
  count: number;
}

function getTodayIsoInTehran() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

/** The quote cart: collect products, then submit a purchase inquiry; the seller replies by phone. */
export function CartView() {
  const router = useRouter();
  const { toast } = useToast();

  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyItems, setBusyItems] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [shippingAddressExtra, setShippingAddressExtra] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(getTodayIsoInTehran);
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const applyCart = useCallback((data: CartData) => {
    setCart(data);
    dispatchEvent(EV_CART_UPDATED, { count: data.count });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/cart");
        const data = (await res.json()) as CartData;
        if (active) applyCart(data);
      } catch {
        if (active) {
          toast({
            title: "خطا در دریافت سبد خرید",
            description: "لطفاً صفحه را دوباره بارگذاری کنید",
            variant: "destructive",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applyCart, toast]);

  function setItemBusy(itemId: string, busy: boolean) {
    setBusyItems((prev) => {
      const next = new Set(prev);
      if (busy) next.add(itemId);
      else next.delete(itemId);
      return next;
    });
  }

  async function updateQuantity(itemId: string, quantity: number) {
    if (quantity < 0) return;
    setItemBusy(itemId, true);
    try {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity }),
      });
      const data = (await res.json()) as CartData & { error?: string };
      if (!res.ok) {
        toast({
          title: "خطا در تغییر تعداد",
          description: data.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      applyCart(data);
    } catch {
      toast({
        title: "خطا در تغییر تعداد",
        description: "اتصال برقرار نشد؛ لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setItemBusy(itemId, false);
    }
  }

  async function removeItem(itemId: string) {
    setItemBusy(itemId, true);
    try {
      const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as CartData & { error?: string };
      if (!res.ok) {
        toast({
          title: "خطا در حذف محصول",
          description: data.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      applyCart(data);
      toast({ title: "محصول از سبد خرید حذف شد" });
    } catch {
      toast({
        title: "خطا در حذف محصول",
        description: "اتصال برقرار نشد؛ لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setItemBusy(itemId, false);
    }
  }

  async function submitInquiry() {
    if (submitting) return;
    if (!cart || cart.items.length === 0) {
      toast({ title: "سبد خرید شما خالی است", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          note: note.trim() || undefined,
          shippingAddressExtra: shippingAddressExtra.trim(),
          deliveryDate,
        }),
      });
      const data = (await res.json()) as { code?: string; error?: string };

      if (res.status === 401) {
        toast({
          title: "ابتدا وارد حساب کاربری شوید",
          variant: "destructive",
        });
        return;
      }
      if (res.status === 429) {
        toast({
          title: "تعداد درخواست‌ها زیاد است",
          description: data.error ?? "لطفاً کمی بعد دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      if (!res.ok || !data.code) {
        toast({
          title: "خطا در ثبت درخواست",
          description: data.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }

      setSubmittedCode(data.code);
      setCart({ id: null, items: [], count: 0 });
      dispatchEvent(EV_CART_UPDATED, { count: 0 });
      setNote("");
      setShippingAddressExtra("");
      setDeliveryDate(getTodayIsoInTehran());
      toast({ title: "درخواست خرید شما ثبت شد" });
      router.refresh();
    } catch {
      toast({
        title: "خطا در ثبت درخواست",
        description: "اتصال برقرار نشد؛ لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  // --- Success state after submitting the inquiry ---
  if (submittedCode) {
    return (
      <Card className="border-emerald-500/50">
        <CardContent className="flex flex-col items-center p-6 text-center sm:p-10">
          <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-7" aria-hidden />
          </span>
          <h2 className="mt-4 text-lg font-bold">درخواست خرید شما ثبت شد</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            کد پیگیری:
            <span dir="ltr" className="ms-2 font-bold text-foreground">
              {submittedCode}
            </span>
          </p>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            کارشناسان فروشگاه برای اعلام قیمت با شما تماس می‌گیرند.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/account/requests">مشاهده درخواست‌های من</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/products">ادامه خرید</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // --- Loading skeleton ---
  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="در حال بارگذاری سبد خرید">
        {[0, 1, 2].map((i) => (
          <Card key={i}>
            <CardContent className="flex items-center gap-4 p-4 sm:p-6">
              <Skeleton className="size-20 shrink-0 rounded-lg" />
              <div className="w-full space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-9 w-40" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  // --- Empty cart ---
  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        title="سبد خرید شما خالی است"
        description="محصولات مورد نظر خود را به سبد اضافه کنید و درخواست خرید خود را ثبت کنید تا برای اعلام قیمت با شما تماس بگیریم."
        action={
          <Button asChild>
            <Link href="/products">
              <Eye aria-hidden />
              مشاهده محصولات
            </Link>
          </Button>
        }
      />
    );
  }

  // --- Cart items + summary ---
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <h2 className="sr-only">محصولات سبد خرید</h2>
        {cart.items.map((item) => {
          const availability =
            AVAILABILITY[item.product.availability] ?? AVAILABILITY.IN_STOCK;
          const orderable = item.product.isOrderable;
          const busy = busyItems.has(item.id);

          return (
            <Card key={item.id} className={cn(busy && "opacity-70")}>
              <CardContent className="flex gap-4 p-4 sm:p-6">
                <Link
                  href={`/products/${item.product.slug}`}
                  aria-label={`مشاهده جزئیات ${item.product.title}`}
                  className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-white sm:size-24"
                >
                  <ProductImage
                    src={item.product.mainImage}
                    alt={item.product.title}
                    sizes="96px"
                    compact
                    fillContainer
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <h3 className="text-sm font-bold leading-6 sm:text-[15px]">
                    <Link
                      href={`/products/${item.product.slug}`}
                      className="line-clamp-2 hover:text-primary"
                    >
                      {item.product.title}
                    </Link>
                  </h3>
                  <p className="text-caption">
                    {item.product.brandTitle ?? "فروشگاه بلو هوم"}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {orderable ? (
                      <p className={cn("flex items-center gap-1.5 text-xs font-medium", availability.className)}>
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            item.product.availability === "IN_STOCK"
                              ? "bg-emerald-500"
                              : "bg-muted-foreground/50"
                          )}
                          aria-hidden
                        />
                        {availability.label}
                      </p>
                    ) : (
                      <Badge variant="destructive">ناموجود</Badge>
                    )}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
                    <div className="flex items-center gap-1 rounded-lg border bg-background p-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-10"
                        aria-label="کاهش تعداد"
                        disabled={!orderable || busy || item.quantity <= 1}
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      >
                        <Minus aria-hidden />
                      </Button>
                      <span
                        className="min-w-8 text-center text-sm font-bold"
                        aria-label={`تعداد: ${toFaDigits(item.quantity)}`}
                      >
                        {toFaDigits(item.quantity)}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-10"
                        aria-label="افزایش تعداد"
                        disabled={!orderable || busy || item.quantity >= 99}
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      >
                        <Plus aria-hidden />
                      </Button>
                    </div>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-10 text-muted-foreground hover:bg-brand-red-soft hover:text-brand-red"
                          aria-label={`حذف ${item.product.title} از سبد خرید`}
                          disabled={busy}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent dir="rtl">
                        <AlertDialogHeader>
                          <AlertDialogTitle>حذف محصول از سبد خرید</AlertDialogTitle>
                          <AlertDialogDescription>
                            آیا از حذف «{item.product.title}» از سبد خرید مطمئن هستید؟
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>انصراف</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-brand-red text-white hover:bg-brand-red/90"
                            onClick={() => removeItem(item.id)}
                          >
                            حذف محصول
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Summary card */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="flex items-center gap-2 font-bold">
              <ShoppingCart className="size-4 text-primary" aria-hidden />
              خلاصه سبد خرید
            </h2>
            <p className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">تعداد کل محصولات</span>
              <span className="font-bold">{toFaDigits(cart.count)}</span>
            </p>

            <div className="flex items-start gap-2 rounded-lg bg-muted p-3">
              <Info className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden />
              <p className="text-sm font-bold leading-6">
                مبلغ نهایی پس از استعلام تلفنی اعلام می‌شود
              </p>
            </div>

            <section className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900 dark:bg-blue-950/20" aria-label="اطلاعات ارسال">
              <div className="space-y-1">
                <p className="text-sm font-extrabold leading-7 text-blue-950 dark:text-blue-100">
                  ارسال با پست فقط و فقط برای استان اصفهان شهر اصفهان است.
                </p>
                <p className="text-sm font-bold leading-6 text-emerald-700 dark:text-emerald-400">
                  پست درون شهر اصفهان رایگان است.
                </p>
                <p className="text-xs leading-6 text-muted-foreground">
                  حداکثر زمان ارسال با پیک ۲ ساعت و حداقل زمان ارسال با پیک ۲۰ دقیقه می‌باشد. در صورت تعویق ارسال به شما اطلاع‌رسانی خواهد شد.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="shipping-main-address" className="text-sm font-semibold">آدرس اصلی</label>
                <Input
                  id="shipping-main-address"
                  value="استان اصفهان، شهر اصفهان"
                  readOnly
                  disabled
                  aria-label="آدرس اصلی ثابت: استان اصفهان، شهر اصفهان"
                  className="cursor-not-allowed bg-muted text-muted-foreground opacity-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="shipping-extra-address" className="text-sm font-semibold">آدرس تکمیلی</label>
                <Textarea
                  id="shipping-extra-address"
                  value={shippingAddressExtra}
                  onChange={(event) => setShippingAddressExtra(event.target.value)}
                  placeholder="خیابان، کوچه، پلاک، واحد و نشانی دقیق..."
                  rows={2}
                  maxLength={500}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold">تاریخ ارسال</label>
                <JalaliDatePicker value={deliveryDate} onChange={setDeliveryDate} />
                <p className="text-[11px] text-muted-foreground">تاریخ امروز به‌صورت پیش‌فرض انتخاب شده است.</p>
              </div>
            </section>

            <div className="space-y-2">
              <label
                htmlFor="cart-note"
                className="text-sm font-medium text-muted-foreground"
              >
                توضیحات دلخواه برای فروشگاه
              </label>
              <Textarea
                id="cart-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="توضیحات دلخواه برای فروشگاه..."
                rows={3}
                maxLength={1000}
              />
            </div>

            <Separator />

            <Button
              type="button"
              disabled={submitting || cart.items.length === 0 || shippingAddressExtra.trim().length < 5 || !deliveryDate}
              onClick={submitInquiry}
              className="min-h-11 w-full bg-brand-red text-white hover:bg-brand-red/90"
            >
              <Send aria-hidden />
              {submitting ? "در حال ثبت درخواست..." : "ثبت درخواست خرید"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              پس از ثبت درخواست، کارشناسان فروشگاه برای اعلام قیمت با شما تماس می‌گیرند.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
