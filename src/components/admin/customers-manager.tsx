
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  MessageSquareText,
  ClipboardList,
  Heart,
  KeyRound,
  RefreshCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { REQUEST_STATUS } from "@/lib/types";
import { faDate, faDateTime, toFaDigits } from "@/lib/format";

interface CustomerRow {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isDisabled: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { favorites: number; inquiries: number; contactRequests: number };
}

interface CustomerDetail extends CustomerRow {
  inquiries: { id: string; code: string; status: string; createdAt: string }[];
  contactRequests: { id: string; code: string; subject: string; status: string; createdAt: string }[];
}

interface ListResponse {
  items: CustomerRow[];
  total: number;
  page: number;
  totalPages: number;
}

function statusInfo(status: string) {
  return REQUEST_STATUS[status] ?? {
    label: status,
    className: "bg-muted text-muted-foreground",
  };
}

const scrollClass =
  "max-h-64 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border [&::-webkit-scrollbar-track]:bg-transparent";

export function CustomersManager() {
  const { toast } = useToast();
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disableTarget, setDisableTarget] = useState<CustomerRow | null>(null);
  const [savingDisabledId, setSavingDisabledId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<CustomerRow | null>(null);
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<CustomerRow | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Debounced search (400ms) resets to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(queryInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [queryInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
      });

      if (query) params.set("q", query);

      const res = await fetch(
        `/api/admin/customers?${params.toString()}`,
        { cache: "no-store" }
      );

      const payload = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          payload?.error ?? "خطا در دریافت فهرست مشتریان"
        );
      }

      setData(payload as ListResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت فهرست مشتریان"
      );
    } finally {
      setLoading(false);
    }
  }, [page, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const loadDetail = useCallback(async (customerId: string) => {
    setDetailLoading(true);
    setDetail(null);

    try {
      const res = await fetch(
        `/api/admin/customers/${customerId}`,
        { cache: "no-store" }
      );

      const payload = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          payload?.error ?? "خطا در دریافت اطلاعات مشتری"
        );
      }

      setDetail(payload as CustomerDetail);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  /** Enable/disable a customer account with optimistic update + rollback. */
  const setDisabled = useCallback(
    async (customer: CustomerRow, isDisabled: boolean) => {
      setSavingDisabledId(customer.id);

      const previous = customer.isDisabled;

      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((c) =>
                c.id === customer.id ? { ...c, isDisabled } : c
              ),
            }
          : prev
      );

      setDetail((prev) =>
        prev && prev.id === customer.id
          ? { ...prev, isDisabled }
          : prev
      );

      try {
        const res = await fetch(
          `/api/admin/customers/${customer.id}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isDisabled }),
          }
        );

        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(
            payload?.error ?? "تغییر وضعیت حساب ناموفق بود"
          );
        }

        toast({
          title: isDisabled
            ? "دسترسی مشتری قطع شد"
            : "دسترسی مشتری فعال شد",
          description: `${customer.firstName} ${customer.lastName}`,
        });
      } catch (err) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                items: prev.items.map((c) =>
                  c.id === customer.id
                    ? { ...c, isDisabled: previous }
                    : c
                ),
              }
            : prev
        );

        setDetail((prev) =>
          prev && prev.id === customer.id
            ? { ...prev, isDisabled: previous }
            : prev
        );

        toast({
          title: "خطا",
          description:
            err instanceof Error
              ? err.message
              : "تغییر وضعیت حساب ناموفق بود",
          variant: "destructive",
        });
      } finally {
        setSavingDisabledId(null);
      }
    },
    [toast]
  );

  /** Permanently delete a customer after explicit confirmation. */
  const deleteCustomer = useCallback(
    async (customer: CustomerRow) => {
      setDeletingId(customer.id);

      try {
        const res = await fetch(
          `/api/admin/customers/${customer.id}`,
          {
            method: "DELETE",
            headers: { Accept: "application/json" },
          }
        );

        const payload = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(
            payload?.error ?? "حذف مشتری ناموفق بود"
          );
        }

        toast({
          title: "مشتری با موفقیت حذف شد",
          description: `${customer.firstName} ${customer.lastName}`,
        });

        setDeleteTarget(null);

        setDetailCustomer((current) =>
          current?.id === customer.id ? null : current
        );

        setDetail((current) =>
          current?.id === customer.id ? null : current
        );

        const remainingItems = data?.items.length ?? 0;

        if (remainingItems <= 1 && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        } else {
          await load();
        }
      } catch (err) {
        toast({
          title: "خطا در حذف مشتری",
          description:
            err instanceof Error
              ? err.message
              : "عملیات حذف انجام نشد",
          variant: "destructive",
        });
      } finally {
        setDeletingId(null);
      }
    },
    [data?.items.length, load, page, toast]
  );

  const saveCustomerPassword = useCallback(async () => {
    if (!passwordTarget || savingPassword) return;
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      toast({
        title: "رمز عبور نامعتبر است",
        description: "رمز باید حداقل ۸ نویسه و شامل حرف انگلیسی و عدد باشد.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "تکرار رمز عبور مطابقت ندارد",
        variant: "destructive",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch(`/api/admin/customers/${passwordTarget.id}/password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "بازنشانی رمز عبور ناموفق بود");

      toast({
        title: "رمز موقت مشتری تنظیم شد",
        description: "نشست‌های قبلی باطل شدند؛ مشتری باید در ورود بعدی رمز را تغییر دهد.",
      });
      setPasswordTarget(null);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast({
        title: "خطا در بازنشانی رمز",
        description: err instanceof Error ? err.message : "عملیات انجام نشد",
        variant: "destructive",
      });
    } finally {
      setSavingPassword(false);
    }
  }, [confirmPassword, newPassword, passwordTarget, savingPassword, toast]);

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? page;
  const total = data?.total ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-6">
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 end-3 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="جستجو بر اساس نام یا شماره موبایل"
                aria-label="جستجوی مشتری"
                className="pe-9"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              className="shrink-0"
            >
              <RefreshCcw aria-hidden="true" />
              بازخوانی
            </Button>
          </div>

          {loading ? (
            <div
              className="flex flex-col gap-2"
              aria-busy="true"
              aria-label="در حال بارگذاری مشتریان"
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-muted-foreground text-sm">{error}</p>

              <Button
                variant="outline"
                size="sm"
                onClick={() => void load()}
              >
                <RefreshCcw aria-hidden="true" />
                تلاش دوباره
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
              {query
                ? "مشتری‌ای با این مشخصات یافت نشد"
                : "مشتری‌ای یافت نشد"}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-[740px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">
                        نام و نام خانوادگی
                      </TableHead>
                      <TableHead className="text-right">
                        شماره موبایل
                      </TableHead>
                      <TableHead className="text-right">
                        تاریخ عضویت
                      </TableHead>
                      <TableHead className="text-right">
                        فعالیت
                      </TableHead>
                      <TableHead className="text-right">
                        وضعیت
                      </TableHead>
                      <TableHead className="text-right">
                        عملیات
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {items.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell className="max-w-48 truncate font-medium">
                          {customer.firstName} {customer.lastName}
                        </TableCell>

                        <TableCell>
                          <span
                            dir="ltr"
                            className="inline-block tabular-nums"
                          >
                            {customer.phone}
                          </span>
                        </TableCell>

                        <TableCell className="text-muted-foreground text-xs">
                          {faDate(customer.createdAt)}
                        </TableCell>

                        <TableCell className="text-muted-foreground text-xs">
                          {toFaDigits(customer._count.favorites)} علاقه‌مندی
                          {" • "}
                          {toFaDigits(customer._count.inquiries)} استعلام
                          {" • "}
                          {toFaDigits(customer._count.contactRequests)} تماس
                        </TableCell>

                        <TableCell>
                          {customer.isDisabled ? (
                            <Badge className="border-transparent bg-brand-red-soft text-red-700">
                              غیرفعال
                            </Badge>
                          ) : (
                            <Badge className="border-transparent bg-emerald-50 text-emerald-700">
                              فعال
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              aria-label={`مشاهده جزئیات ${customer.firstName} ${customer.lastName}`}
                              title="مشاهده جزئیات"
                              onClick={() => {
                                setDetailCustomer(customer);
                                void loadDetail(customer.id);
                              }}
                            >
                              <Eye aria-hidden="true" />
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 text-brand-blue hover:bg-brand-blue-soft hover:text-brand-blue"
                              aria-label={`بازنشانی رمز عبور ${customer.firstName} ${customer.lastName}`}
                              title="تعیین رمز موقت جدید"
                              disabled={savingPassword || deletingId === customer.id}
                              onClick={() => {
                                setPasswordTarget(customer);
                                setNewPassword("");
                                setConfirmPassword("");
                              }}
                            >
                              <KeyRound className="size-4" aria-hidden="true" />
                            </Button>

                            <Switch
                              checked={!customer.isDisabled}
                              disabled={
                                savingDisabledId === customer.id ||
                                deletingId === customer.id
                              }
                              onCheckedChange={(next) => {
                                if (next) {
                                  void setDisabled(customer, false);
                                } else {
                                  setDisableTarget(customer);
                                }
                              }}
                              aria-label={`قطع یا فعال‌سازی دسترسی ${customer.firstName} ${customer.lastName}`}
                            />

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              disabled={
                                deletingId === customer.id ||
                                savingDisabledId === customer.id
                              }
                              title="حذف مشتری"
                              aria-label={`حذف مشتری ${customer.firstName} ${customer.lastName}`}
                              onClick={() => setDeleteTarget(customer)}
                            >
                              {deletingId === customer.id ? (
                                <Loader2
                                  className="size-4 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Trash2
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-muted-foreground text-xs">
                  صفحه {toFaDigits(currentPage)} از {toFaDigits(totalPages)}
                  {" • "}
                  مجموع {toFaDigits(total)} مشتری
                </span>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    disabled={currentPage >= totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(p + 1, totalPages))
                    }
                    aria-label="صفحه بعد"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Button>

                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    disabled={currentPage <= 1}
                    onClick={() =>
                      setPage((p) => Math.max(p - 1, 1))
                    }
                    aria-label="صفحه قبلی"
                  >
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Confirm dialog for disabling access */}
      <AlertDialog
        open={!!disableTarget}
        onOpenChange={(open) => {
          if (!open) setDisableTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>قطع دسترسی مشتری</AlertDialogTitle>
            <AlertDialogDescription>
              با غیرفعال‌سازی، دسترسی مشتری فوراً قطع می‌شود و همه نشست‌های
              فعال او بسته خواهند شد.
              آیا از قطع دسترسی «{disableTarget?.firstName} {disableTarget?.lastName}» مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (disableTarget) {
                  void setDisabled(disableTarget, true);
                }
                setDisableTarget(null);
              }}
            >
              قطع دسترسی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm permanent customer deletion. */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deletingId) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دائمی مشتری</AlertDialogTitle>
            <AlertDialogDescription className="leading-8">
              آیا از حذف مشتری «{deleteTarget?.firstName} {deleteTarget?.lastName}» مطمئن هستید؟
              حساب کاربری، نشست‌ها، سبد خرید، علاقه‌مندی‌ها و گفت‌وگوی
              پشتیبانی او حذف می‌شوند.
              سوابق استعلام خرید و درخواست‌های تماس حفظ می‌شوند، اما از حساب
              مشتری جدا خواهند شد.
              این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>
              انصراف
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={!!deletingId}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();

                if (deleteTarget && !deletingId) {
                  void deleteCustomer(deleteTarget);
                }
              }}
            >
              {deletingId ? (
                <>
                  <Loader2
                    className="me-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                  در حال حذف...
                </>
              ) : (
                "حذف دائمی مشتری"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Customer details */}
      <Dialog
        open={!!detailCustomer}
        onOpenChange={(open) => {
          if (!open) {
            setDetailCustomer(null);
            setDetail(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader className="text-right">
            <DialogTitle>
              {detailCustomer
                ? `${detailCustomer.firstName} ${detailCustomer.lastName}`
                : "جزئیات مشتری"}
            </DialogTitle>
            <DialogDescription>
              پروفایل مشتری و فعالیت‌های اخیر او
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div
              className="flex items-center justify-center py-10"
              aria-busy="true"
            >
              <Loader2
                className="text-muted-foreground size-6 animate-spin"
                aria-hidden="true"
              />
            </div>
          ) : detail ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground block text-xs">
                    نام و نام خانوادگی
                  </span>
                  <span className="text-sm font-medium">
                    {detail.firstName} {detail.lastName}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-xs">
                    شماره موبایل
                  </span>
                  <span
                    dir="ltr"
                    className="inline-block text-sm font-medium tabular-nums"
                  >
                    {detail.phone}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-xs">
                    تاریخ عضویت
                  </span>
                  <span className="text-sm">
                    {faDate(detail.createdAt)}
                  </span>
                </div>

                <div>
                  <span className="text-muted-foreground block text-xs">
                    وضعیت حساب
                  </span>
                  <span className="mt-1 block">
                    {detail.isDisabled ? (
                      <Badge className="border-transparent bg-brand-red-soft text-red-700">
                        غیرفعال
                      </Badge>
                    ) : (
                      <Badge className="border-transparent bg-emerald-50 text-emerald-700">
                        فعال
                      </Badge>
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
                  <Heart
                    className="text-brand-red size-4"
                    aria-hidden="true"
                  />
                  <span className="text-lg font-bold">
                    {toFaDigits(detail._count.favorites)}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    علاقه‌مندی‌ها
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
                  <ClipboardList
                    className="text-brand-red size-4"
                    aria-hidden="true"
                  />
                  <span className="text-lg font-bold">
                    {toFaDigits(detail._count.inquiries)}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    استعلام خرید
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
                  <MessageSquareText
                    className="text-brand-red size-4"
                    aria-hidden="true"
                  />
                  <span className="text-lg font-bold">
                    {toFaDigits(detail._count.contactRequests)}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    درخواست تماس
                  </span>
                </div>
              </div>

              <Separator />

              <section aria-label="استعلام‌های خرید مشتری">
                <h3 className="mb-2 text-sm font-semibold">
                  استعلام‌های خرید
                </h3>

                {detail.inquiries.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    استعلام خریدی ثبت نشده است
                  </p>
                ) : (
                  <div className={`rounded-lg border ${scrollClass}`}>
                    {detail.inquiries.map((inquiry) => {
                      const status = statusInfo(inquiry.status);

                      return (
                        <div
                          key={inquiry.id}
                          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 last:border-b-0"
                        >
                          <span dir="ltr" className="text-sm font-bold">
                            {inquiry.code}
                          </span>

                          <Badge
                            variant="secondary"
                            className={`border-transparent ${status.className}`}
                          >
                            {status.label}
                          </Badge>

                          <span className="text-muted-foreground text-xs">
                            {faDateTime(inquiry.createdAt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section aria-label="درخواست‌های تماس مشتری">
                <h3 className="mb-2 text-sm font-semibold">
                  درخواست‌های تماس
                </h3>

                {detail.contactRequests.length === 0 ? (
                  <p className="text-muted-foreground text-xs">
                    درخواست تماسی ثبت نشده است
                  </p>
                ) : (
                  <div className={`rounded-lg border ${scrollClass}`}>
                    {detail.contactRequests.map((request) => {
                      const status = statusInfo(request.status);

                      return (
                        <div
                          key={request.id}
                          className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 last:border-b-0"
                        >
                          <span className="line-clamp-1 text-sm font-medium">
                            {request.subject}
                          </span>

                          <Badge
                            variant="secondary"
                            className={`border-transparent ${status.className}`}
                          >
                            {status.label}
                          </Badge>

                          <span className="text-muted-foreground text-xs">
                            {faDateTime(request.createdAt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : (
            <p className="text-muted-foreground py-6 text-center text-sm">
              اطلاعات مشتری در دسترس نیست
            </p>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!passwordTarget}
        onOpenChange={(open) => {
          if (!open && !savingPassword) {
            setPasswordTarget(null);
            setNewPassword("");
            setConfirmPassword("");
          }
        }}
      >
        <DialogContent dir="rtl" className="sm:max-w-md">
          <DialogHeader className="text-right">
            <DialogTitle>تعیین رمز موقت مشتری</DialogTitle>
            <DialogDescription className="leading-7">
              برای {passwordTarget?.firstName} {passwordTarget?.lastName} رمز تازه تعیین کنید.
              رمز فعلی مشتری قابل مشاهده نیست. پس از ثبت، همه نشست‌های قبلی او بسته می‌شوند
              و در ورود بعدی باید رمز موقت را به رمز شخصی خود تغییر دهد.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="customer-new-password" className="text-sm font-semibold">رمز موقت جدید</label>
              <Input
                id="customer-new-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                maxLength={128}
                placeholder="حداقل ۸ نویسه، شامل حرف و عدد"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="customer-confirm-password" className="text-sm font-semibold">تکرار رمز موقت</label>
              <Input
                id="customer-confirm-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                maxLength={128}
                placeholder="رمز را دوباره وارد کنید"
              />
            </div>
            <p className="text-xs leading-6 text-muted-foreground">
              این رمز فقط برای تحویل امن به خود مشتری است؛ آن را در گفت‌وگوی عمومی یا یادداشت‌های درخواست ثبت نکنید.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={savingPassword} onClick={() => setPasswordTarget(null)}>
                انصراف
              </Button>
              <Button type="button" disabled={savingPassword || !newPassword || !confirmPassword} onClick={() => void saveCustomerPassword()}>
                {savingPassword ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <KeyRound className="size-4" aria-hidden="true" />}
                ثبت رمز جدید
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
