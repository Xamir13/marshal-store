"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  FileText,
  Loader2,
  Paperclip,
  Phone,
  Search,
  Send,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { faDateTime, faRelative, toFaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  SUPPORT_STATUS,
  faChatTime,
  faFileSize,
  isImageAttachment,
  supportStatusLabel,
  type SupportConversationInfo,
  type SupportMessageData,
} from "@/components/support/support-shared";

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "", label: "همه" },
  { value: "NEW", label: "جدید" },
  { value: "OPEN", label: "باز" },
  { value: "WAITING_FOR_CUSTOMER", label: "در انتظار مشتری" },
  { value: "RESOLVED", label: "حل‌شده" },
  { value: "CLOSED", label: "بسته‌شده" },
];

const STATUS_OPTIONS = ["NEW", "OPEN", "WAITING_FOR_CUSTOMER", "RESOLVED", "CLOSED"];

const PAGE_SIZE = 20;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_EXTS = ["pdf", "jpg", "jpeg", "png", "webp", "txt", "docx"];
const FILE_INPUT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.docx";

interface ConversationListItem {
  id: string;
  status: string;
  unreadForAdmin: number;
  unreadForUser: number;
  lastMessageAt: string;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; phone: string };
  lastMessagePreview: string;
  lastMessageHasAttachment: boolean;
}

interface ThreadData {
  conversation: SupportConversationInfo & {
    user: { id: string; firstName: string; lastName: string; phone: string; createdAt: string };
  };
  messages: SupportMessageData[];
}

/** Two-pane support inbox: conversation list + message thread. */
export function SupportInbox() {
  const { toast } = useToast();

  // list state
  const [items, setItems] = useState<ConversationListItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // thread state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [thread, setThread] = useState<ThreadData | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);

  // composer state
  const [reply, setReply] = useState("");
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const threadScrollRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const refreshListRef = useRef<() => void>(() => {});

  // debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [query]);

  const refreshList = useCallback(async () => {
    try {
      const sp = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      });
      if (debouncedQuery) sp.set("q", debouncedQuery);
      if (statusFilter) sp.set("status", statusFilter);
      const res = await fetch(`/api/admin-support/conversations?${sp.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setListError("خطا در بارگذاری گفتگوها");
        return;
      }
      const data = await res.json();
      setListError(null);
      setItems((prev) => (data.page > 1 ? [...prev, ...(data.items ?? [])] : data.items ?? []));
      setTotalPages(data.totalPages ?? 1);
    } catch {
      setListError("ارتباط با سرور برقرار نشد");
    } finally {
      setListLoading(false);
    }
  }, [debouncedQuery, statusFilter, page]);

  useEffect(() => {
    setListLoading(true);
    refreshList();
  }, [refreshList]);

  refreshListRef.current = refreshList;

  const refreshThread = useCallback(async (id: string, silent: boolean) => {
    if (!silent) setThreadLoading(true);
    try {
      const res = await fetch(`/api/admin-support/conversations/${id}`, { cache: "no-store" });
      if (!res.ok) {
        setThreadError(res.status === 404 ? "گفتگو یافت نشد" : "خطا در بارگذاری گفتگو");
        return;
      }
      const data = await res.json();
      setThread(data);
      setThreadError(null);
      if (!silent) refreshListRef.current();
    } catch {
      setThreadError("ارتباط با سرور برقرار نشد");
    } finally {
      setThreadLoading(false);
    }
  }, []);

  // open a conversation (also marks unreadForAdmin = 0 server-side)
  const selectConversation = useCallback(
    (id: string) => {
      setSelectedId(id);
      setReply("");
      setReplyFile(null);
      setAttachError(null);
      refreshThread(id, false);
    },
    [refreshThread]
  );

  // poll the open thread every 5s (paused on hidden tabs / while sending)
  useEffect(() => {
    if (!selectedId) return;
    const interval = setInterval(() => {
      if (document.hidden || sendingRef.current) return;
      refreshThread(selectedId, true);
      refreshListRef.current();
    }, 5000);
    const onVisible = () => {
      if (!document.hidden && selectedId && !sendingRef.current) {
        refreshThread(selectedId, true);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [selectedId, refreshThread]);

  // auto-scroll thread to bottom on new messages
  useEffect(() => {
    const el = threadScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [thread?.messages.length, selectedId]);

  function pickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_SIZE) {
      setAttachError("حجم فایل پیوست حداکثر ۱۰ مگابایت است");
      return;
    }
    const ext = (file.name.toLowerCase().split(".").pop() ?? "").trim();
    if (!ALLOWED_EXTS.includes(ext)) {
      setAttachError("فرمت مجاز نیست؛ فقط PDF، تصویر (JPG، PNG، WebP)، متن و Word");
      return;
    }
    setAttachError(null);
    setReplyFile(file);
  }

  async function sendReply() {
    const body = reply.trim();
    if (sending || (!body && !replyFile) || !selectedId) return;
    sendingRef.current = true;
    setSending(true);
    try {
      const fd = new FormData();
      fd.append("body", body);
      if (replyFile) fd.append("attachment", replyFile);
      const res = await fetch(`/api/admin-support/conversations/${selectedId}`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: "ارسال پاسخ ناموفق بود",
          description: data?.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      setReply("");
      setReplyFile(null);
      await refreshThread(selectedId, true);
      refreshListRef.current();
    } catch {
      toast({
        title: "خطای شبکه",
        description: "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  async function changeStatus(id: string, status: string) {
    if (!thread || thread.conversation.id !== id) return;
    setStatusUpdating(true);
    try {
      const res = await fetch(`/api/admin-support/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          title: "تغییر وضعیت ناموفق بود",
          description: data?.error ?? "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        return;
      }
      setThread((t) => (t ? { ...t, conversation: { ...t.conversation, status } } : t));
      refreshListRef.current();
      toast({ title: "وضعیت گفتگو به‌روزرسانی شد" });
    } catch {
      toast({
        title: "خطای شبکه",
        description: "ارتباط با سرور برقرار نشد؛ دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setStatusUpdating(false);
    }
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendReply();
    }
  }

  return (
    <div
      className={cn(
        "grid min-h-0 gap-4",
        "lg:h-[calc(100dvh-11rem)] lg:grid-cols-[minmax(280px,340px)_1fr]"
      )}
    >
      {/* Conversations list */}
      <aside
        className={cn(
          "flex min-h-0 flex-col rounded-xl border bg-card",
          selectedId && "hidden lg:flex"
        )}
        aria-label="فهرست گفتگوهای پشتیبانی"
      >
        <div className="space-y-3 border-b p-3">
          <div className="relative">
            <Search
              className="absolute top-1/2 start-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جستجوی نام یا شماره موبایل..."
              aria-label="جستجوی گفتگوها"
              className="ps-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="فیلتر وضعیت">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s.value || "all"}
                type="button"
                onClick={() => {
                  setStatusFilter(s.value);
                  setPage(1);
                }}
                aria-pressed={statusFilter === s.value}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-xs font-medium transition-colors",
                  statusFilter === s.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="blue-home-scrollbar min-h-0 flex-1 overflow-y-auto">
          {listLoading && items.length === 0 ? (
            <div className="space-y-3 p-3" aria-hidden>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2 rounded-lg border p-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-full" />
                </div>
              ))}
            </div>
          ) : listError && items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-6 text-center">
              <p className="text-sm text-muted-foreground">{listError}</p>
              <Button variant="outline" size="sm" onClick={() => refreshList()}>
                تلاش مجدد
              </Button>
            </div>
          ) : items.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              گفتگویی یافت نشد.
            </p>
          ) : (
            <ul className="divide-y">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => selectConversation(item.id)}
                    aria-current={selectedId === item.id ? "true" : undefined}
                    className={cn(
                      "flex w-full flex-col gap-1.5 p-3 text-start transition-colors hover:bg-accent/60",
                      selectedId === item.id && "bg-accent"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-bold">
                        {item.user.firstName} {item.user.lastName}
                      </span>
                      {item.unreadForAdmin > 0 && (
                        <Badge className="bg-brand-red text-white">
                          {toFaDigits(item.unreadForAdmin)} جدید
                        </Badge>
                      )}
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {faRelative(item.lastMessageAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-caption" dir="ltr">
                        {item.user.phone}
                      </span>
                      <Badge
                        variant="outline"
                        className={cn("shrink-0", SUPPORT_STATUS[item.status]?.className)}
                      >
                        {supportStatusLabel(item.status)}
                      </Badge>
                    </div>
                    <p className="truncate text-caption">
                      {item.lastMessageHasAttachment && "📎 "}
                      {item.lastMessagePreview || "پیام متنی ندارد"}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {page < totalPages && items.length > 0 && (
            <div className="p-3">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setPage((p) => p + 1)}
                disabled={listLoading}
              >
                نمایش گفتگوهای بیشتر
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Thread pane */}
      <section
        className={cn(
          "flex min-h-0 flex-col rounded-xl border bg-card",
          !selectedId && "hidden lg:flex"
        )}
        aria-label="متن گفتگو"
      >
        {!selectedId ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <p className="text-sm font-bold">یک گفتگو را انتخاب کنید</p>
            <p className="text-caption">
              برای مشاهده و پاسخ به پیام‌های مشتری، از فهرست سمت راست یک گفتگو را باز کنید.
            </p>
          </div>
        ) : threadLoading && !thread ? (
          <div className="space-y-3 p-4" aria-hidden>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-20 w-3/4" />
            <Skeleton className="h-20 w-2/3" />
          </div>
        ) : threadError && !thread ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm text-muted-foreground">{threadError}</p>
            <Button variant="outline" size="sm" onClick={() => refreshThread(selectedId, false)}>
              تلاش مجدد
            </Button>
          </div>
        ) : thread && thread.conversation ? (
          <>
            {/* Thread header */}
            <div className="flex flex-col gap-2 border-b p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setSelectedId(null)}
                  aria-label="بازگشت به فهرست گفتگوها"
                >
                  <ArrowRight className="size-4" aria-hidden />
                </Button>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {thread.conversation.user.firstName} {thread.conversation.user.lastName}
                  </p>
                  <p className="flex items-center gap-1 text-caption">
                    <Phone className="size-3" aria-hidden />
                    <span dir="ltr">{thread.conversation.user.phone}</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden text-caption sm:inline">
                  آخرین فعالیت: {faDateTime(thread.conversation.lastMessageAt)}
                </span>
                <Select
                  value={thread.conversation.status}
                  onValueChange={(v) => changeStatus(thread.conversation.id, v)}
                  disabled={statusUpdating}
                >
                  <SelectTrigger className="w-44" aria-label="تغییر وضعیت گفتگو">
                    {statusUpdating ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SUPPORT_STATUS[s]?.label ?? s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={threadScrollRef}
              className="blue-home-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4 max-lg:max-h-[55dvh]"
              role="log"
              aria-label="پیام‌های گفتگو"
            >
              {thread.messages.map((message) => {
                const isAdmin = message.senderRole === "ADMIN";
                return (
                  <div
                    key={message.id}
                    className={cn("flex", isAdmin ? "justify-end" : "justify-start")}
                  >
                    <div className="max-w-[85%] space-y-1">
                      <div
                        className={cn(
                          "rounded-2xl px-3.5 py-2.5 text-sm leading-6",
                          isAdmin
                            ? "rounded-es-md bg-primary text-primary-foreground"
                            : "rounded-ss-md border bg-muted"
                        )}
                      >
                        {message.body && (
                          <p className="whitespace-pre-wrap break-words" dir="auto">
                            {message.body}
                          </p>
                        )}
                        {message.attachmentUrl && (
                          <div className={cn("mt-2", !message.body && "mt-0")}>
                            {isImageAttachment(message.attachmentName) ? (
                              <a
                                href={message.attachmentUrl}
                                download={message.attachmentName ?? undefined}
                                aria-label={`دانلود تصویر پیوست: ${message.attachmentName}`}
                                className="block"
                              >
                                <img
                                  src={message.attachmentUrl}
                                  alt={`پیوست تصویری از ${isAdmin ? "پشتیبانی" : "مشتری"}`}
                                  className="max-h-40 w-auto max-w-full rounded-lg border object-cover"
                                  loading="lazy"
                                />
                              </a>
                            ) : (
                              <a
                                href={message.attachmentUrl}
                                download={message.attachmentName ?? undefined}
                                className={cn(
                                  "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium underline-offset-4 hover:underline",
                                  isAdmin ? "bg-primary-foreground/15" : "bg-background"
                                )}
                              >
                                <FileText className="size-4 shrink-0" aria-hidden />
                                <span className="min-w-0 truncate" dir="auto">
                                  {message.attachmentName}
                                </span>
                                {typeof message.attachmentSize === "number" && (
                                  <span className="shrink-0 opacity-80">
                                    ({faFileSize(message.attachmentSize)})
                                  </span>
                                )}
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <p
                        className={cn(
                          "text-[11px] text-muted-foreground",
                          isAdmin ? "text-end" : "text-start"
                        )}
                      >
                        {faChatTime(message.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              {thread.messages.length === 0 && (
                <p className="py-8 text-center text-caption">
                  این گفتگو هنوز پیامی ندارد.
                </p>
              )}
            </div>

            {/* Reply composer */}
            <div className="shrink-0 border-t p-3">
              {replyFile && (
                <div className="mb-2 flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
                  <FileText className="size-4 shrink-0 text-accent-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-xs" dir="auto">
                    {replyFile.name}
                  </span>
                  <span className="shrink-0 text-caption">{faFileSize(replyFile.size)}</span>
                  <button
                    type="button"
                    onClick={() => setReplyFile(null)}
                    aria-label="حذف فایل پیوست"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full hover:bg-accent"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              )}
              {attachError && (
                <p className="mb-2 text-caption text-brand-red" role="alert">
                  {attachError}
                </p>
              )}
              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={FILE_INPUT_ACCEPT}
                  onChange={pickFile}
                  className="hidden"
                  aria-hidden="true"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending}
                  aria-label="افزودن فایل پیوست (حداکثر ۱۰ مگابایت)"
                  title="افزودن فایل پیوست"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
                >
                  <Paperclip className="size-4" aria-hidden />
                </button>
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  rows={1}
                  maxLength={5000}
                  placeholder="پاسخ خود را بنویسید..."
                  aria-label="متن پاسخ"
                  className="min-h-11 max-h-33 flex-1 resize-none py-2.5"
                />
                <button
                  type="button"
                  onClick={sendReply}
                  disabled={sending || (reply.trim().length === 0 && !replyFile)}
                  aria-label="ارسال پاسخ"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                >
                  {sending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Send className="size-4 -scale-x-100" aria-hidden />
                  )}
                </button>
              </div>
              <p className="mt-1 text-caption">
                پس از ارسال پاسخ، وضعیت گفتگو به «در انتظار مشتری» تغییر می‌کند.
              </p>
            </div>
          </>
        ) : null}
      </section>
    </div>
  );
}
