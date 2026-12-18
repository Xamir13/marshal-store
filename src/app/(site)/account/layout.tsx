import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Phone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { requirePageUser } from "@/lib/auth";
import { AccountNav } from "@/components/account/account-nav";
import { PushNotificationSetup } from "@/components/notifications/push-notification-setup";
import { ForceChangePassword } from "@/components/admin/force-change-password";

export const metadata: Metadata = {
  title: "حساب کاربری من",
};

/**
 * Authenticated account shell: greeting header + side navigation.
 *
 * Customer/admin separation (server-side, not cosmetic): an authenticated
 * ADMIN never reaches the customer dashboard — the layout redirects straight
 * to the dedicated administrator panel before any customer UI can render.
 * Customer favorites, cart, requests and profile widgets are therefore
 * unreachable for admin accounts on /account/* routes.
 *
 * The user-identity block is an explicit Persian RTL component: the avatar
 * stands on the RIGHT of its text content, Persian text aligns to the right
 * and spacing follows the RTL reading flow.
 */
export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageUser("/account");

  // Administrators land directly in the management panel — never in the
  // customer dashboard.
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  if (user.mustChangePassword) {
    return <ForceChangePassword audience="customer" />;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header
        dir="rtl"
        className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        {/* Identity block — avatar first in DOM = right side in RTL */}
        <div className="flex flex-row items-center gap-3 sm:gap-4">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-bold text-primary-foreground shadow-sm sm:size-14 sm:text-xl"
          >
            {user.firstName.charAt(0)}
          </span>
          <div className="min-w-0 flex flex-col items-start gap-1 text-start">
            <h1 className="text-base font-bold leading-7 sm:text-lg">
              سلام، {`${user.firstName} ${user.lastName}`}
            </h1>
            <p className="flex flex-row items-center gap-1.5 text-helper">
              <Phone className="size-3.5 shrink-0" aria-hidden />
              <span dir="ltr" className="tabular-nums">
                {user.phone}
              </span>
            </p>
          </div>
        </div>

        <Badge className="w-fit bg-primary hover:bg-primary">
          {user.role === "ADMIN" ? "مدیر فروشگاه" : "حساب مشتری"}
        </Badge>
      </header>

      <PushNotificationSetup />

      <div className="mt-6 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="min-w-0">
          <AccountNav
            user={{
              firstName: user.firstName,
              lastName: user.lastName,
              phone: user.phone,
              role: user.role,
            }}
          />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
