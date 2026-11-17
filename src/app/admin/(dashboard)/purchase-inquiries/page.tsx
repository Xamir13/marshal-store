"use client";

import { PurchaseInquiriesManager } from "@/components/admin/purchase-inquiries-manager";

/** Purchase inquiries (price quotes) inbox for the seller dashboard. */
export default function AdminPurchaseInquiriesPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">درخواست‌های خرید (استعلام قیمت)</h1>
        <p className="text-muted-foreground text-sm">
          بررسی اقلام درخواستی، ثبت پاسخ فروشنده و پیگیری وضعیت استعلام‌ها
        </p>
      </header>
      <PurchaseInquiriesManager />
    </div>
  );
}
