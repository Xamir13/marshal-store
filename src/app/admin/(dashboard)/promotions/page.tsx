"use client";

import { PromotionsManager } from "@/components/admin/promotions-manager";

/** Promotions management: which products appear in each homepage section. */
export default function AdminPromotionsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">مدیریت بخش‌های ویژه</h1>
        <p className="text-muted-foreground text-sm">
          انتخاب محصولات نمایش‌داده‌شده در بخش‌های صفحه اصلی و ترتیب آن‌ها
        </p>
      </header>
      <PromotionsManager />
    </div>
  );
}
