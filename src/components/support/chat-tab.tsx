"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  FileText,
  Loader2,
  Paperclip,
  RotateCcw,
  Send,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  faChatTime,
  faFileSize,
  isImageAttachment,
  supportStatusLabel,
  type SupportConversationInfo,
  type SupportMessageData,
  type SupportUserInfo,
} from "@/components/support/support-shared";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_BODY_LENGTH = 5000;
const ALLOWED_EXTS = ["pdf", "jpg", "jpeg", "png", "webp", "txt", "docx"];
const FILE_INPUT_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.txt,.docx";

interface PendingMessage {
  localId: string;
  body: string;
  file: File | null;
  status: "sending" | "error";
  error?: string;
  /** Upload progress percent (0-100) while status === "sending". */
  progress: number;
}

interface ChatTabProps {
  user: SupportUserInfo;
  /** Called after the customer reads new replies / sends a message. */
  onUnreadRefresh?: () => void;
}

/** Customer-side support chat with optimistic sending and 4s polling. */
export function ChatTab({ user, onUnreadRefresh }: ChatTabProps) {
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [conversation, setConversation] = useState<SupportConversationInfo | null>(null);
  const [messages, setMessages] = useState<SupportMessageData[]>([]);
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [dividerBeforeId, setDividerBeforeId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/support/conversation?markRead=1", { cache: "no-store" });
      if (res.status === 404) {
        setConversation(null);
        setMessages([]);
        setLoadError(null);
        return;
      }
      if (!res.ok) {
        setLoadError("خطا در بارگذاری گفتگو؛ لطفاً دوباره تلاش کنید");
        return;
      }
      const data = await res.json();
      setConversation(data.conversation ?? null);
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setLoadError(null);
      // Place the «جدید» divider once, before the first unread admin reply.
      setDividerBeforeId((prev) => {
        if (prev) return prev;
        const unread = typeof data.unreadForUser === "number" ? data.unreadForUser : 0;
        const list = Array.isArray(data.messages) ? data.messages : [];
        if (unread > 0 && list.length > 0) {
          const idx = list.length - unread;
          return idx <= 0 ? "__top__" : list[idx].id;
        }
        return null;
      });
    } catch {
      setLoadError("ارتباط با سرور برقرار نشد؛ لطفاً اتصال خود را بررسی کنید");
    } finally {
      setLoading(false);
    }
  }, []);

  // Poll every 4s while the chat is visible; pause on hidden tabs.
  useEffect(() => {
    load();
    const interval = setInterval(() => {
      if (!document.hidden) load();
    }, 4000);
    const onVisible = () => {
      if (!document.hidden) load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, pending.length]);

  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  };

  function pickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow re-selecting the same file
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
    setAttachment(file);
  }

  function removeFromPending(localId: string) {
    setPending((p) => p.filter((m) => m.localId !== localId));
  }

  const setPendingProgress = useCallback((localId: string, progress: number) => {
    setPending((p) =>
      p.map((m) => (m.localId === localId ? { ...m, progress } : m))
    );
  }, []);

  /** XHR (not fetch) so the composer can show real upload progress. */
  const postMessage = useCallback(
    (body: string, file: File | null, onProgress: (pct: number) => void): Promise<{
      ok: boolean;
      data: { message?: SupportMessageData; error?: string };
    }> =>
      new Promise((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/support/messages");
        xhr.responseType = "json";
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable && e.total > 0) {
            onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
          }
        };
        xhr.onerror = () => resolve({ ok: false, data: {} });
        xhr.onload = () =>
          resolve({ ok: xhr.status >= 200 && xhr.status < 300, data: xhr.response ?? {} });
        const fd = new FormData();
        fd.append("body", body);
        if (file) fd.append("attachment", file);
        xhr.send(fd);
      }),
    []
  );

  const transmit = useCallback(
    async (body: string, file: File | null, localId?: string) => {
      setSending(true);
      try {
        const { ok: okStatus, data } = await postMessage(body, file, (pct) => {
          if (localId) setPendingProgress(localId, pct);
        });
        if (!okStatus) {
          if (localId) {
            setPending((p) =>
              p.map((m) =>
                m.localId === localId
                  ? { ...m, status: "error", error: data?.error ?? "ارسال پیام ناموفق بود" }
                  : m
              )
            );
          }
          return;
        }
        if (localId) removeFromPending(localId);
        const message = data.message as SupportMessageData | undefined;
        if (message) {
          // Server truth replaces the optimistic bubble (dedupe by id).
          setMessages((prev) =>
            prev.some((m) => m.id === message.id) ? prev : [...prev, message]
          );
          setConversation((prev) =>
            prev ?? {
              id: message.conversationId ?? "new",
              status: "OPEN",
              unreadForAdmin: 1,
              unreadForUser: 0,
              lastMessageAt: message.createdAt,
              createdAt: message.createdAt,
            }
          );
        }
        onUnreadRefresh?.();
      } catch {
        if (localId) {
          setPending((p) =>
            p.map((m) =>
              m.localId === localId
                ? { ...m, status: "error", error: "ارتباط با سرور برقرار نشد" }
                : m
            )
          );
        }
      } finally {
        setSending(false);
      }
    },
    [onUnreadRefresh, postMessage, setPendingProgress]
  );

  function sendCurrentDraft() {
    const body = draft.trim();
    if (sending) return;
    if (!body && !attachment) return;
    const localId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const file = attachment;
    setPending((p) => [...p, { localId, body, file, status: "sending", progress: 0 }]);
    setDraft("");
    setAttachment(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    transmit(body, file, localId);
  }

  async function retryPending(localId: string) {
    const entry = pending.find((m) => m.localId === localId);
    if (!entry || sending) return;
    setPending((p) =>
      p.map((m) => (m.localId === localId ? { ...m, status: "sending", error: undefined } : m))
    );
    await transmit(entry.body, entry.file, localId);
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !isMobile) {
      e.preventDefault();
      sendCurrentDraft();
    }
  }

  const dividerInsert = (message: SupportMessageData, index: number) => {
    if (dividerBeforeId === "__top__" && index === 0) {
      return <NewDivider key="divider-top" />;
    }
    if (dividerBeforeId === message.id) {
      return <NewDivider key={`divider-${message.id}`} />;
    }
    return null;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Partner header */}
      <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-brand-blue-soft">
          <Store className="size-5 text-accent-foreground" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">پشتیبانی فروشگاه بلو هوم</p>
          <p className="text-caption">
            {conversation
              ? `وضعیت گفتگو: ${supportStatusLabel(conversation.status)}`
              : "پاسخگویی در ساعات کاری فروشگاه"}
          </p>
        </div>
      </div>

      {/* Message list */}
      <div
        ref={listRef}
        className="blue-home-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
        role="log"
        aria-label="پیام‌های گفتگوی پشتیبانی"
        aria-live="polite"
      >
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
            <span className="sr-only">در حال بارگذاری پیام‌ها</span>
          </div>
        ) : loadError ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <AlertCircle className="size-8 text-brand-red" aria-hidden />
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" size="sm" onClick={() => { setLoading(true); load(); }}>
              تلاش مجدد
            </Button>
          </div>
        ) : messages.length === 0 && pending.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
            <Store className="size-10 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-bold">گفتگوی شما با پشتیبانی</p>
            <p className="text-caption">
              سلام {user.firstName} عزیز؛ سوال یا درخواست خود را بنویسید تا کارشناسان ما پاسخ دهند.
            </p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div key={message.id}>
                {dividerInsert(message, index)}
                <MessageBubble message={message} />
              </div>
            ))}
            {pending.map((entry) => (
              <PendingBubble
                key={entry.localId}
                entry={entry}
                onRetry={() => retryPending(entry.localId)}
                onDismiss={() => removeFromPending(entry.localId)}
              />
            ))}
          </>
        )}
      </div>

      {/* Composer */}
      <div className="shrink-0 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {attachment && (
          <div className="mb-2 flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2">
            <FileText className="size-4 shrink-0 text-accent-foreground" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-xs" dir="auto">
              {attachment.name}
            </span>
            <span className="shrink-0 text-caption">{faFileSize(attachment.size)}</span>
            <button
              type="button"
              onClick={() => setAttachment(null)}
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
            ref={textareaRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              autoResize();
            }}
            onKeyDown={handleTextareaKeyDown}
            rows={1}
            maxLength={MAX_BODY_LENGTH}
            placeholder="پیام خود را بنویسید..."
            aria-label="متن پیام"
            className="min-h-11 max-h-33 flex-1 resize-none py-2.5"
          />
          <button
            type="button"
            onClick={sendCurrentDraft}
            disabled={sending || (draft.trim().length === 0 && !attachment)}
            aria-label="ارسال پیام"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Send className="size-4 -scale-x-100" aria-hidden />
            )}
          </button>
        </div>
        {draft.length > 4500 && (
          <p className="mt-1 text-left text-caption" dir="ltr">
            {toFaDigits(draft.length)}/{toFaDigits(MAX_BODY_LENGTH)}
          </p>
        )}
      </div>
    </div>
  );
}

/** «جدید» divider marking unread admin replies. */
function NewDivider() {
  return (
    <div className="flex items-center gap-2 py-1" role="separator" aria-label="پیام‌های جدید">
      <span className="h-px flex-1 bg-brand-red/30" />
      <Badge variant="outline" className="border-brand-red/40 text-brand-red">
        جدید
      </Badge>
      <span className="h-px flex-1 bg-brand-red/30" />
    </div>
  );
}

function MessageBubble({ message }: { message: SupportMessageData }) {
  const isCustomer = message.senderRole === "CUSTOMER";
  const isAdmin = message.senderRole === "ADMIN";

  return (
    <div className={cn("flex", isCustomer ? "justify-end" : "justify-start")}>
      <div className="max-w-[85%] space-y-1">
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-sm leading-6",
            isCustomer
              ? "rounded-es-md bg-primary text-primary-foreground"
              : "rounded-ss-md border bg-muted"
          )}
        >
          {isAdmin && (
            <p className="mb-1 text-caption font-bold text-accent-foreground">
              کارشناس پشتیبانی
            </p>
          )}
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
                  className="block overflow-hidden rounded-lg"
                >
                  <img
                    src={message.attachmentUrl}
                    alt={`پیوست تصویری: ${message.attachmentName}`}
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
                    isCustomer ? "bg-primary-foreground/15" : "bg-background"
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
            isCustomer ? "text-start" : "text-end"
          )}
        >
          {faChatTime(message.createdAt)}
        </p>
      </div>
    </div>
  );
}

function PendingBubble({
  entry,
  onRetry,
  onDismiss,
}: {
  entry: PendingMessage;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const failed = entry.status === "error";
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] space-y-1">
        <div
          className={cn(
            "rounded-2xl rounded-es-md px-3.5 py-2.5 text-sm leading-6",
            failed ? "border border-brand-red/50 bg-brand-red-soft" : "bg-primary/60 text-primary-foreground"
          )}
        >
          {entry.body && (
            <p className="whitespace-pre-wrap break-words" dir="auto">
              {entry.body}
            </p>
          )}
          {entry.file && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs">
              {failed ? (
                <FileText className="size-3.5 shrink-0" aria-hidden />
              ) : (
                <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
              )}
              <span className="min-w-0 truncate" dir="auto">
                {entry.file.name}
              </span>
            </div>
          )}
        </div>
        {failed ? (
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-brand-red">
              {entry.error ?? "ارسال ناموفق بود"}
            </span>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 text-[11px]"
              onClick={onRetry}
            >
              <RotateCcw className="size-3" aria-hidden />
              تلاش مجدد
            </Button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="حذف پیام ناموفق"
              className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            {entry.file && entry.progress > 0 && entry.progress < 100
              ? `در حال ارسال پیوست... ٪${toFaDigits(entry.progress)}`
              : "در حال ارسال..."}
          </p>
        )}
      </div>
    </div>
  );
}
