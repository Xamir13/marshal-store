"use client";

import { SupportInbox } from "@/components/admin/support-inbox";

/** Support conversations inbox for the seller dashboard. */
export default function AdminSupportPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">مدیریت پشتیبانی</h1>
        <p className="text-muted-foreground text-sm">
          گفتگوی آنلاین با مشتریان، پاسخ به پیام‌ها و تغییر وضعیت گفتگوها
        </p>
      </header>
      <SupportInbox />
    </div>
  );
}
