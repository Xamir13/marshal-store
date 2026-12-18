"use client";

import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { AdminChangePasswordForm } from "@/components/admin/admin-change-password-form";

/** Site-wide content and settings management. */
export default function AdminSettingsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">تنظیمات و محتوای سایت</h1>
        <p className="text-muted-foreground text-sm">
          تغییرات بلافاصله در سایت عمومی اعمال می‌شود
        </p>
      </header>
      <AdminChangePasswordForm />
      <SiteSettingsForm />
    </div>
  );
}
