import { OverviewDashboard } from "@/components/admin/overview-dashboard";

/** Seller dashboard landing page: store overview (server shell + client dashboard). */
export default function AdminOverviewPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">نمای کلی فروشگاه</h1>
        <p className="text-muted-foreground text-sm">
          خلاصه وضعیت فروشگاه، درخواست‌های اخیر و روند فعالیت‌ها در دو هفته گذشته
        </p>
      </header>
      <OverviewDashboard />
    </div>
  );
}
