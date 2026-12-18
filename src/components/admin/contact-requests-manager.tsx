"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  RefreshCcw,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { REQUEST_STATUS } from "@/lib/types";
import { faDateTime, toFaDigits } from "@/lib/format";

/* ------------------------------------------------------------------ */
/* Shared pieces (also consumed by the purchase-inquiries manager)     */
/* ------------------------------------------------------------------ */

export const STATUS_OPTIONS = [
  { value: "NEW", label: "جدید" },
  { value: "IN_PROGRESS", label: "در حال بررسی" },
  { value: "ANSWERED", label: "پاسخ داده شده" },
  { value: "CLOSED", label: "بسته شده" },
] as const;

export interface RequestNoteItem {
  id: string;
  body: string;
  createdAt: string;
}

export function statusInfo(status: string) {
  return REQUEST_STATUS[status] ?? { label: status, className: "bg-muted text-muted-foreground" };
}

export function StatusBadge({ status }: { status: string }) {
  const info = statusInfo(status);
  return (
    <Badge variant="secondary" className={`border-transparent ${info.className}`}>
      {info.label}
    </Badge>
  );
}

/** Debounced filter bar shared by the two request inboxes. */
export function RequestFilterBar({
  status,
  onStatusChange,
  from,
  onFromChange,
  to,
  onToChange,
  query,
  onQueryChange,
  onRefresh,
}: {
  status: string;
  onStatusChange: (value: string) => void;
  from: string;
  onFromChange: (value: string) => void;
  to: string;
  onToChange: (value: string) => void;
  query: string;
  onQueryChange: (value: string) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <Select value={status || "ALL"} onValueChange={(value) => onStatusChange(value === "ALL" ? "" : value)}>
        <SelectTrigger className="w-full lg:w-44" aria-label="فیلتر وضعیت">
          <SelectValue placeholder="همه وضعیت‌ها" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
          {STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="date"
        value={from}
        onChange={(e) => onFromChange(e.target.value)}
        aria-label="از تاریخ"
        className="w-full lg:w-40"
      />
      <Input
        type="date"
        value={to}
        onChange={(e) => onToChange(e.target.value)}
        aria-label="تا تاریخ"
        className="w-full lg:w-40"
      />
      <div className="relative flex-1">
        <Search
          className="text-muted-foreground pointer-events-none absolute top-1/2 end-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="جستجو در نام، شماره، موضوع و کد پیگیری"
          aria-label="جستجو در درخواست‌ها"
          className="pe-9"
        />
      </div>
      <Button variant="outline" size="sm" onClick={onRefresh} className="shrink-0">
        <RefreshCcw aria-hidden="true" />
        بازخوانی
      </Button>
    </div>
  );
}

/** Internal notes list + composer, shared by both request dialogs. */
export function InternalNotes({
  notes,
  postUrl,
  onCreated,
}: {
  notes: RequestNoteItem[];
  postUrl: string;
  onCreated: (note: RequestNoteItem) => void;
}) {
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);

  const addNote = async () => {
    const trimmed = body.trim();
    if (trimmed.length < 2) return;
    setSaving(true);
    try {
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: trimmed }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "ثبت یادداشت ناموفق بود");
      onCreated(payload as RequestNoteItem);
      setBody("");
      toast({ title: "یادداشت داخلی ثبت شد" });
    } catch (err) {
      toast({
        title: "خطا",
        description: err instanceof Error ? err.message : "ثبت یادداشت ناموفق بود",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-label="یادداشت‌های داخلی">
      <div className="mb-2 flex items-center gap-2">
        <StickyNote className="text-brand-red size-4" aria-hidden="true" />
        <h3 className="text-sm font-semibold">یادداشت‌های داخلی</h3>
        <span className="text-muted-foreground text-xs">(فقط برای فروشنده)</span>
      </div>
      {notes.length === 0 ? (
        <p className="text-muted-foreground mb-3 text-xs">هنوز یادداشتی ثبت نشده است</p>
      ) : (
        <div className="mb-3 flex max-h-44 flex-col gap-2 overflow-y-auto rounded-lg border bg-muted/40 p-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
          {notes.map((note) => (
            <div key={note.id} className="rounded-md border bg-card p-2.5">
              <p className="text-sm leading-6">{note.body}</p>
              <span className="text-muted-foreground mt-1 block text-xs">{faDateTime(note.createdAt)}</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="یادداشت داخلی برای پیگیری این درخواست بنویسید..."
          aria-label="متن یادداشت داخلی"
        />
        <Button
          size="sm"
          className="self-start"
          disabled={saving || body.trim().length < 2}
          onClick={() => void addNote()}
        >
          {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          افزودن یادداشت
        </Button>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Contact requests manager                                            */
/* ------------------------------------------------------------------ */

interface ContactRequestItem {
  id: string;
  code: string;
  userId: string | null;
  firstName: string;
  lastName: string;
  phone: string;
  subject: string;
  productTitle: string | null;
  message: string;
  contactMethod: string;
  status: string;
  sellerReply: string | null;
  createdAt: string;
  updatedAt: string;
  notes: RequestNoteItem[];
}

interface ListResponse {
  items: ContactRequestItem[];
  total: number;
  page: number;
  totalPages: number;
}

function methodLabel(method: string) {
  return method === "MESSAGING_APP" ? "پیام‌رسان" : "تماس تلفنی";
}

export function ContactRequestsManager() {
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
  const [selected, setSelected] = useState<ContactRequestItem | null>(null);
  const [sellerReplyDraft, setSellerReplyDraft] = useState("");
  const [savingSellerReply, setSavingSellerReply] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactRequestItem | null>(null);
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
      const res = await fetch(`/api/admin/contact-requests?${params.toString()}`, { cache: "no-store" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "خطا در دریافت درخواست‌های تماس");
      setData(payload as ListResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت درخواست‌های تماس");
    } finally {
      setLoading(false);
    }
  }, [page, status, from, to, query]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Permanently delete a contact request after explicit confirmation. */
  const deleteContactRequest = useCallback(async (request: ContactRequestItem) => {
    setDeletingId(request.id);
    try {
      const res = await fetch(`/api/admin/contact-requests/${request.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error ?? "حذف درخواست تماس ناموفق بود");

      setData((prev) => prev ? {
        ...prev,
        items: prev.items.filter((item) => item.id !== request.id),
        total: Math.max(0, prev.total - 1),
      } : prev);
      setSelected((prev) => prev?.id === request.id ? null : prev);
      setDeleteTarget(null);
      toast({ title: "درخواست تماس حذف شد", description: request.code });

      const remaining = data?.items.length ?? 0;
      if (remaining <= 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await load();
    } catch (err) {
      toast({
        title: "خطا در حذف درخواست تماس",
        description: err instanceof Error ? err.message : "عملیات حذف انجام نشد",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  }, [data?.items.length, load, page, toast]);

  /** Change status of a request (immediate PATCH from the dialog). */
  const changeStatus = useCallback(
    async (item: ContactRequestItem, next: string) => {
      const previous = item.status;
      const apply = (updater: (request: ContactRequestItem) => ContactRequestItem) => {
        setData((prev) =>
          prev ? { ...prev, items: prev.items.map((r) => updater(r)) } : prev
        );
        setSelected((prev) => (prev && prev.id === item.id ? updater(prev) : prev));
      };
      apply((r) => (r.id === item.id ? { ...r, status: next } : r));
      try {
        const res = await fetch(`/api/admin/contact-requests/${item.id}`, {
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

  const saveSellerReply = useCallback(
    async (item: ContactRequestItem) => {
      const previous = item.sellerReply ?? "";
      const next = sellerReplyDraft.trim();
      setSavingSellerReply(true);
      const apply = (request: ContactRequestItem) =>
        request.id === item.id ? { ...request, sellerReply: next || null } : request;
      setData((prev) => (prev ? { ...prev, items: prev.items.map(apply) } : prev));
      setSelected((prev) => (prev?.id === item.id ? apply(prev) : prev));
      try {
        const res = await fetch(`/api/admin/contact-requests/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sellerReply: next }),
        });
        const payload = await res.json().catch(() => null);
        if (!res.ok) throw new Error(payload?.error ?? "ذخیره پاسخ فروشگاه ناموفق بود");
        toast({ title: "پاسخ فروشگاه ذخیره شد" });
      } catch (err) {
        const rollback = (request: ContactRequestItem) =>
          request.id === item.id ? { ...request, sellerReply: previous || null } : request;
        setData((prev) => (prev ? { ...prev, items: prev.items.map(rollback) } : prev));
        setSelected((prev) => (prev?.id === item.id ? rollback(prev) : prev));
        setSellerReplyDraft(previous);
        toast({
          title: "خطا",
          description: err instanceof Error ? err.message : "ذخیره پاسخ فروشگاه ناموفق بود",
          variant: "destructive",
        });
      } finally {
        setSavingSellerReply(false);
      }
    },
    [sellerReplyDraft, toast]
  );

  const handleNoteCreated = useCallback((note: RequestNoteItem) => {
    const attach = (request: ContactRequestItem) => ({ ...request, notes: [note, ...request.notes] });
    setData((prev) => (prev ? { ...prev, items: prev.items.map((r) => attach(r)) } : prev));
    setSelected((prev) => (prev ? attach(prev) : prev));
  }, []);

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
              {hasFilters ? "موردی با این فیلترها یافت نشد" : "درخواست تماسی ثبت نشده است"}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">کد</TableHead>
                      <TableHead className="text-right">نام</TableHead>
                      <TableHead className="text-right">موضوع</TableHead>
                      <TableHead className="text-right">شماره</TableHead>
                      <TableHead className="text-right">روش تماس</TableHead>
                      <TableHead className="text-right">وضعیت</TableHead>
                      <TableHead className="text-right">تاریخ</TableHead>
                      <TableHead className="text-right">اکشن</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>
                          <span dir="ltr" className="inline-block text-sm font-bold">
                            {request.code}
                          </span>
                        </TableCell>
                        <TableCell className="max-w-40 truncate font-medium">
                          {request.firstName} {request.lastName}
                        </TableCell>
                        <TableCell className="max-w-56 truncate">{request.subject}</TableCell>
                        <TableCell>
                          <span dir="ltr" className="inline-block tabular-nums">
                            {request.phone}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{methodLabel(request.contactMethod)}</Badge>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={request.status} />
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {faDateTime(request.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-9"
                              aria-label={`مشاهده جزئیات درخواست ${request.code}`}
                              onClick={() => {
                                setSelected(request);
                                setSellerReplyDraft(request.sellerReply ?? "");
                              }}
                            >
                              <Eye aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="size-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              aria-label={`حذف درخواست تماس ${request.code}`}
                              title="حذف درخواست تماس"
                              disabled={deletingId === request.id}
                              onClick={() => setDeleteTarget(request)}
                            >
                              {deletingId === request.id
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

      {/* Request details */}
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
            <DialogDescription>جزئیات درخواست تماس و پیگیری فروشنده</DialogDescription>
          </DialogHeader>

          {selected ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 rounded-lg border p-4 sm:grid-cols-2">
                <div>
                  <span className="text-muted-foreground block text-xs">نام و نام خانوادگی</span>
                  <span className="text-sm font-medium">
                    {selected.firstName} {selected.lastName}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">شماره تماس</span>
                  <span dir="ltr" className="inline-block text-sm font-medium tabular-nums">
                    {selected.phone}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">روش تماس</span>
                  <span className="mt-1 block">
                    <Badge variant="outline">{methodLabel(selected.contactMethod)}</Badge>
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-xs">تاریخ ثبت</span>
                  <span className="text-sm">{faDateTime(selected.createdAt)}</span>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-muted-foreground block text-xs">موضوع</span>
                  <span className="text-sm font-medium">{selected.subject}</span>
                </div>
                {selected.productTitle ? (
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground block text-xs">محصول مرتبط</span>
                    <span className="mt-1 block">
                      <Badge variant="outline">{selected.productTitle}</Badge>
                    </span>
                  </div>
                ) : null}
              </div>

              <section aria-label="متن پیام">
                <h3 className="mb-1 text-sm font-semibold">متن پیام</h3>
                <div className="rounded-lg bg-muted p-3">
                  {selected.message.split("\n").map((line, index) => (
                    <p key={index} className="text-sm leading-7">
                      {line}
                    </p>
                  ))}
                </div>
              </section>

              {selected.userId ? (
                <p className="text-muted-foreground text-xs">
                  مشتری مرتبط: {selected.firstName} {selected.lastName} (
                  <span dir="ltr" className="inline-block">
                    {selected.phone}
                  </span>
                  )
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                <Label htmlFor="contact-status" className="text-sm">
                  تغییر وضعیت:
                </Label>
                <Select
                  value={selected.status}
                  onValueChange={(value) => void changeStatus(selected, value)}
                >
                  <SelectTrigger id="contact-status" className="w-44" aria-label="وضعیت درخواست">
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

              <section aria-label="پاسخ فروشگاه" className="space-y-2 rounded-lg border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900 dark:bg-blue-950/20">
                <h3 className="text-sm font-bold">پاسخ قابل مشاهده برای مشتری</h3>
                <Textarea
                  value={sellerReplyDraft}
                  onChange={(event) => setSellerReplyDraft(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="پاسخ نهایی فروشگاه را برای مشتری بنویسید..."
                  aria-label="پاسخ فروشگاه به مشتری"
                />
                <Button
                  size="sm"
                  disabled={savingSellerReply}
                  onClick={() => { if (selected) void saveSellerReply(selected); }}
                >
                  {savingSellerReply ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                  ذخیره پاسخ برای مشتری
                </Button>
              </section>

              <Separator />

              <InternalNotes
                notes={selected.notes}
                postUrl={`/api/admin/contact-requests/${selected.id}`}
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
            <AlertDialogTitle>حذف درخواست تماس</AlertDialogTitle>
            <AlertDialogDescription className="leading-8">
              آیا از حذف درخواست «{deleteTarget?.code}» از طرف {deleteTarget?.firstName} {deleteTarget?.lastName} مطمئن هستید؟
              یادداشت‌های داخلی مرتبط نیز حذف می‌شوند. این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!deletingId}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!deletingId}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget && !deletingId) void deleteContactRequest(deleteTarget);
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
