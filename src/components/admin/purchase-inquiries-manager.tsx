"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Package,
  RefreshCcw,
  Save,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { faDateTime, toFaDigits } from "@/lib/format";
import {
  InternalNotes,
  STATUS_OPTIONS,
  StatusBadge,
  RequestFilterBar,
  type RequestNoteItem,
} from "@/components/admin/contact-requests-manager";

interface InquiryItem {
  id: string;
  productTitle: string;
  quantity: number;
}

interface PurchaseInquiryItem {
  id: string;
  code: string;
  userId: string | null;
  customerName: string;
  phone: string;
  note: string | null;
  shippingProvince: string;
  shippingCity: string;
  shippingAddressExtra: string | null;
  deliveryDate: string | null;
  status: string;
  sellerNote: string | null;
  createdAt: string;
  updatedAt: string;
  items: InquiryItem[];
  notes: RequestNoteItem[];
}

interface ListResponse {
  items: PurchaseInquiryItem[];
  total: number;
  page: number;
  totalPages: number;
}

export function PurchaseInquiriesManager() {
  const { toast } = useToast();
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PurchaseInquiryItem | null>(null);
  const [sellerNoteDraft, setSellerNoteDraft] = useState("");
  const [savingSellerNote, setSavingSellerNote] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseInquiryItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Debounced search (400ms) resets to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(queryInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [queryInput]);

  // Any filter change goes back to page 1.
  useEffect(() => {
    setPage(1);
  }, [status, from, to]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (status) params.set("status", status);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (query) params.set("q", query);
      const res = await fetch(`/api/admin/purchase-inquiries?${params.toString()}`, {
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "خطا در دریافت درخواست‌های خرید");
      setData(payload as ListResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت درخواست‌های خرید");
    } finally {
      setLoading(false);
    }
  }, [page, status, from, to, query]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Permanently delete a purchase inquiry after explicit confirmation. */
  const deleteInquiry = useCallback(async (inquiry: PurchaseInquiryItem) => {
    setDeletingId(inquiry.id);
    try {
      const res = await fetch(`/api/admin/purchase-inquiries/${inquiry.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "حذف درخواست خرید ناموفق بود");

      setData((prev) => prev ? {
        ...prev,
        items: prev.items.filter((item) => item.id !== inquiry.id),
        total: Math.max(0, prev.total - 1),
      } : prev);
      setSelected((prev) => prev?.id === inquiry.id ? null : prev);
      setDeleteTarget(null);
      toast({ title: "درخواست خرید حذف شد", description: inquiry.code });

      const remaining = data?.items.length ?? 0;
      if (remaining <= 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await load();
    } catch (err) {
      toast({
        title: "خطا در حذف درخواست خرید",
        description: err instanceof Error ? err.message : "عملیات حذف انجام نشد",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  }, [data?.items.length, load, page, toast]);

  /** Change status of an inquiry (immediate PATCH from the dialog). */
  const changeStatus = useCallback(
    async (item: PurchaseInquiryItem, next: string) => {
      const previous = item.status;
      const apply = (updater: (inquiry: PurchaseInquiryItem) => PurchaseInquiryItem) => {
        setData((prev) => (prev ? { ...prev, items: prev.items.map((r) => updater(r)) } : prev));
        setSelected((prev) => (prev && prev.id === item.id ? updater(prev) : prev));
      };
      apply((r) => (r.id === item.id ? { ...r, status: next } : r));
      try {
        const res = await fetch(`/api/admin/purchase-inquiries/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: next }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error ?? "تغییر وضعیت ناموفق بود");
        toast({ title: "وضعیت به‌روزرسانی شد" });
      } catch (err) {
        apply((r) => (r.id === item.id ? { ...r, status: previous } : r));
        toast({
          title: "خطا",
          description: err instanceof Error ? err.message : "تغییر وضعیت ناموفق بود",
          variant: "destructive",
        });
      }
    },
    [toast]
  );

  /** Persist the seller (public) note with the explicit save button. */
  const saveSellerNote = useCallback(
    async (item: PurchaseInquiryItem) => {
      setSavingSellerNote(true);
      const previous = item.sellerNote ?? "";
      const next = sellerNoteDraft.trim();
      const apply = (updater: (inquiry: PurchaseInquiryItem) => PurchaseInquiryItem) => {
        setData((prev) => (prev ? { ...prev, items: prev.items.map((r) => updater(r)) } : prev));
        setSelected((prev) => (prev && prev.id === item.id ? updater(prev) : prev));
      };
      apply((r) => (r.id === item.id ? { ...r, sellerNote: next || null } : r));
      try {
        const res = await fetch(`/api/admin/purchase-inquiries/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sellerNote: next }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error ?? "ذخیره پاسخ فروشنده ناموفق بود");
        toast({ title: "پاسخ فروشنده ذخیره شد" });
      } catch (err) {
        apply((r) => (r.id === item.id ? { ...r, sellerNote: previous || null } : r));
        toast({
          title: "خطا",
          description: err instanceof Error ? err.message : "ذخیره پاسخ فروشنده ناموفق بود",
          variant: "destructive",
        });
      } finally {
        setSavingSellerNote(false);
      }
    },
    [sellerNoteDraft, toast]
  );

  const handleNoteCreated = useCallback((note: RequestNoteItem) => {
    const attach = (inquiry: PurchaseInquiryItem) => ({ ...inquiry, notes: [note, ...inquiry.notes] });
    setData((prev) => (prev ? { ...prev, items: prev.items.map((r) => attach(r)) } : prev));
    setSelected((prev) => (prev ? attach(prev) : prev));
  }, []);

  const openDetails = (item: PurchaseInquiryItem) => {
    setSelected(item);
    setSellerNoteDraft(item.sellerNote ?? "");
  };

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const currentPage = data?.page ?? page;
  const total = data?.total ?? 0;
  const hasFilters = !!(status || from || to || query);

  return (
    <div className="flex flex-col gap-4">
      <Card className="py-6">
        <CardContent className="flex flex-col gap-4">
          <RequestFilterBar
            status={status}
            onStatusChange={setStatus}
            from={from}
            onFromChange={setFrom}
            to={to}
            onToChange={setTo}
            query={queryInput}
            onQueryChange={setQueryInput}
            onRefresh={() => void load()}
          />

          {loading ? (
            <div className="flex flex-col gap-2" aria-busy="true" aria-label="در حال بارگذاری درخواست‌ها">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p className="text-muted-foreground text-sm">{error}</p>
              <Button variant="outline" size="sm" onClick={() => void load()}>
                <RefreshCcw aria-hidden="true" />
                تلاش دوباره
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border border-dashed px-4 py-10 text-center text-sm">
              {hasFilters ? "موردی با این فیلترها یافت نشد" : "درخواست خریدی ثبت نشده است"}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-[700px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">کد</TableHead>
                      <TableHead className="text-right">مشتری</TableHead>
                      <TableHead className="text-right">شماره</TableHead>
                      <TableHead className="text-right">اقلام</TableHead>
                      <TableHead className="text-right">وضعیت</TableHead>
                      <TableHead className="text-right">تاریخ</TableHead>
                      <TableHead className="text-right">اکشن</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((inquiry) => (
                      <TableRow key={inquiry.id}>
                        <TableCell>
                          <span dir="ltr" className="inline-block text-sm font-bold">
                            {inquiry.code}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-40 truncate font-medium">
                          {inquiry.customerName}
                        </TableCell>
                        <TableCell>
                          <span dir="ltr" className="inline-block tabular-nums">
                            {inquiry.phone}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs">{toFaDigits(inquiry.items.length)} قلم</TableCell>
                        <TableCell>
                          <StatusBadge status={inquiry.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {faDateTime(inquiry.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              aria-label={`مشاهده جزئیات درخواست ${inquiry.code}`}
                              onClick={() => openDetails(inquiry)}
                            >
                              <Eye aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={`حذف درخواست خرید ${inquiry.code}`}
                              title="حذف درخواست خرید"
                              disabled={deletingId === inquiry.id}
                              onClick={() => setDeleteTarget(inquiry)}
                            >
                              {deletingId === inquiry.id
                                ? <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                                : <Trash2 className="size-4" aria-hidden="true" />}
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
                  صفحه {toFaDigits(currentPage)} از {toFaDigits(totalPages)} • مجموع {toFaDigits(total)} درخواست
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                    aria-label="صفحه بعد"
                  >
                    <ChevronLeft aria-hidden="true" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-9"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(p - 1, 1))}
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

      {/* Inquiry details */}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader className="text-right">
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span dir="ltr" className="font-bold">
                {selected?.code}
              </span>
              {selected ? <StatusBadge status={selected.status} /> : null}
            </DialogTitle>
            <DialogDescription>جزئیات استعلام خرید و پاسخ فروشنده</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground block text-xs">نام مشتری</span>
                  <span className="text-sm font-medium">{selected.customerName}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">شماره تماس</span>
                  <span dir="ltr" className="inline-block text-sm font-medium tabular-nums">
                    {selected.phone}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">تاریخ ثبت</span>
                  <span className="text-sm">{faDateTime(selected.createdAt)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">تعداد اقلام</span>
                  <span className="text-sm">{toFaDigits(selected.items.length)} قلم</span>
                </div>
              </div>

              {selected.note ? (
                <section aria-label="یادداشت مشتری">
                  <h3 className="mb-1 text-sm font-semibold">توضیحات مشتری</h3>
                  <div className="rounded-lg bg-muted p-3">
                    {selected.note.split("\n").map((line, index) => (
                      <p key={index} className="text-sm leading-7">
                        {line}
                      </p>
                    ))}
                  </div>
                </section>
              ) : null}

              <section aria-label="اطلاعات ارسال" className="rounded-lg border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900 dark:bg-blue-950/20">
                <h3 className="mb-3 text-sm font-bold">اطلاعات ارسال</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs text-muted-foreground">آدرس اصلی</span>
                    <p className="mt-1 text-sm font-medium">{selected.shippingProvince}، شهر {selected.shippingCity}</p>
                  </div>
                  <div>
                    <span className="block text-xs text-muted-foreground">تاریخ ارسال انتخابی</span>
                    <p className="mt-1 text-sm font-medium">
                      {selected.deliveryDate
                        ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "full", timeZone: "Asia/Tehran" }).format(new Date(selected.deliveryDate))
                        : "ثبت نشده"}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <span className="block text-xs text-muted-foreground">آدرس تکمیلی</span>
                  <p className="mt-1 whitespace-pre-line text-sm leading-7">{selected.shippingAddressExtra || "ثبت نشده"}</p>
                </div>
              </section>

              <section aria-label="اقلام درخواستی">
                <h3 className="mb-2 text-sm font-semibold">اقلام درخواستی</h3>
                {selected.items.length === 0 ? (
                  <p className="text-muted-foreground text-xs">قلمی ثبت نشده است</p>
                ) : (
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">نام محصول</TableHead>
                          <TableHead className="text-right">تعداد</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selected.items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>
                              <span className="flex items-center gap-2 text-sm">
                                <Package className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
                                {item.productTitle}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm">×{toFaDigits(item.quantity)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>

              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="inquiry-status" className="text-sm">
                  تغییر وضعیت:
                </Label>
                <Select
                  value={selected.status}
                  onValueChange={(value) => void changeStatus(selected, value)}
                >
                  <SelectTrigger id="inquiry-status" className="w-44" aria-label="وضعیت استعلام">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <section aria-label="پاسخ فروشنده">
                <div className="mb-1 flex items-center gap-2">
                  <h3 className="text-sm font-semibold">پاسخ فروشنده</h3>
                  <span className="text-muted-foreground text-xs">(قابل مشاهده برای مشتری)</span>
                </div>
                <Textarea
                  value={sellerNoteDraft}
                  onChange={(e) => setSellerNoteDraft(e.target.value)}
                  rows={3}
                  placeholder="پاسخ یا توضیح خود را برای مشتری بنویسید..."
                  aria-label="متن پاسخ فروشنده"
                />
                <Button
                  size="sm"
                  className="mt-2"
                  disabled={savingSellerNote || sellerNoteDraft.trim() === (selected.sellerNote ?? "")}
                  onClick={() => void saveSellerNote(selected)}
                >
                  {savingSellerNote ? (
                    <Loader2 className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Save aria-hidden="true" />
                  )}
                  ذخیره پاسخ
                </Button>
              </section>

              <Separator />

              <InternalNotes
                notes={selected.notes}
                postUrl={`/api/admin/purchase-inquiries/${selected.id}`}
                onCreated={handleNoteCreated}
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deletingId) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>حذف درخواست خرید</AlertDialogTitle>
            <AlertDialogDescription className="leading-8">
              آیا از حذف درخواست «{deleteTarget?.code}» متعلق به {deleteTarget?.customerName} مطمئن هستید؟
              اقلام و یادداشت‌های داخلی مرتبط نیز حذف می‌شوند. این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!deletingId}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget && !deletingId) void deleteInquiry(deleteTarget);
              }}
            >
              {deletingId ? "در حال حذف..." : "حذف دائمی درخواست"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
