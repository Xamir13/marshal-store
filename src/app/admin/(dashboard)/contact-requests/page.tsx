"use client";

import { ContactRequestsManager } from "@/components/admin/contact-requests-manager";

/** Contact requests inbox for the seller dashboard. */
export default function AdminContactRequestsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">درخواست‌های تماس</h1>
        <p className="text-muted-foreground text-sm">
          پیگیری درخواست‌های تماس مشتریان، تغییر وضعیت و ثبت یادداشت‌های داخلی
        </p>
      </header>
      <ContactRequestsManager />
    </div>
  );
}
