"use client";

import { toFaDigits } from "@/lib/format";

/** Shared client types for the support center. */

export interface SupportMessageData {
  id: string;
  conversationId?: string;
  senderRole: string; // CUSTOMER | ADMIN
  body: string;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentSize: number | null;
  createdAt: string;
}

export interface SupportConversationInfo {
  id: string;
  status: string;
  unreadForAdmin: number;
  unreadForUser: number;
  lastMessageAt: string;
  createdAt: string;
}

export interface SupportUserInfo {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
}

const CHAT_TIME_FMT = new Intl.DateTimeFormat("fa-IR", {
  hour: "2-digit",
  minute: "2-digit",
});

const CHAT_DATETIME_FMT = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "short",
  timeStyle: "short",
});

/** Today → «۱۴:۰۳», otherwise short Jalali date + time. */
export function faChatTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toDateString() === new Date().toDateString()
      ? CHAT_TIME_FMT.format(d)
      : CHAT_DATETIME_FMT.format(d);
  } catch {
    return "";
  }
}

/** Human-readable Persian file size. */
export function faFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${toFaDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) {
    return `${toFaDigits(Math.round(bytes / 1024))} کیلوبایت`;
  }
  return `${toFaDigits((bytes / (1024 * 1024)).toFixed(1).replace(".", "٫"))} مگابایت`;
}

const IMAGE_EXTS = ["jpg", "jpeg", "png", "webp"];

export function isImageAttachment(name: string | null | undefined): boolean {
  if (!name) return false;
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return IMAGE_EXTS.includes(ext);
}

/** Status labels shared by the customer drawer and the admin inbox. */
export const SUPPORT_STATUS: Record<string, { label: string; className: string }> = {
  NEW: { label: "جدید", className: "bg-brand-blue-soft text-accent-foreground" },
  OPEN: { label: "باز", className: "bg-teal-50 text-teal-700" },
  WAITING_FOR_CUSTOMER: { label: "در انتظار پاسخ", className: "bg-amber-50 text-amber-700" },
  RESOLVED: { label: "حل‌شده", className: "bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "بسته‌شده", className: "bg-muted text-muted-foreground" },
};

export function supportStatusLabel(status: string): string {
  return SUPPORT_STATUS[status]?.label ?? status;
}
