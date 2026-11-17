"use client";

import { CustomersManager } from "@/components/admin/customers-manager";

/** Customer accounts management for the seller dashboard. */
export default function AdminCustomersPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">مدیریت مشتریان</h1>
        <p className="text-muted-foreground text-sm">
          مشاهده حساب‌های مشتریان، فعالیت‌های آن‌ها و مدیریت دسترسی
        </p>
      </header>
      <CustomersManager />
    </div>
  );
}
