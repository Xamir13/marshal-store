import type { Metadata } from "next";

import { requirePageAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/admin/admin-shell";
import { ForceChangePassword } from "@/components/admin/force-change-password";

export const metadata: Metadata = {
  title: { absolute: "پنل مدیریت | بلو هوم" },
  robots: { index: false, follow: false },
};

/**
 * Guarded admin layout: only authenticated admins pass; first-login admins
 * must change their initial password before the shell is revealed.
 */
export default async function AdminDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const admin = await requirePageAdmin();

  if (admin.mustChangePassword) {
    return <ForceChangePassword />;
  }

  return <AdminShell>{children}</AdminShell>;
}
