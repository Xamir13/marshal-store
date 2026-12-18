"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CirclePlay,
  ClipboardList,
  Heart,
  Image as ImageIcon,
  MessageSquareText,
  Package,
  RefreshCcw,
  Users,
  Video,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_STATUS } from "@/lib/types";
import { AuditReport } from "@/components/admin/audit-report";
import { faDateTime, toFaDigits } from "@/lib/format";

interface StatsData {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  totalCustomers: number;
  newContactRequests: number;
  totalContactRequests: number;
  pendingInquiries: number;
  totalInquiries: number;
  totalStories: number;
  totalVideos: number;
  activeBanners: number;
  totalBanners: number;
  totalFavorites: number;
}

interface TrendPoint {
  date: string;
  label: string;
  contacts: number;
  inquiries: number;
  customers: number;
}

interface LatestContact {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  subject: string;
  status: string;
  createdAt: string;
}

interface LatestInquiry {
  id: string;
  code: string;
  customerName: string;
  status: string;
  createdAt: string;
  items: { id: string; productTitle: string; quantity: number }[];
}

interface StatsResponse {
  stats: StatsData;
  trend: TrendPoint[];
  latestContacts: LatestContact[];
  latestInquiries: LatestInquiry[];
}

function statusInfo(status: string) {
  return REQUEST_STATUS[status] ?? { label: status, className: "bg-muted text-muted-foreground" };
}

export function OverviewDashboard() {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(payload?.error ?? "خطا در دریافت آمار داشبورد");
      }
      setData(payload as StatsResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در دریافت آمار داشبورد");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <OverviewSkeleton />;

  if (error || !data) {
    return (
      <Card className="p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">{error ?? "اطلاعاتی برای نمایش وجود ندارد"}</p>
          <Button variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCcw aria-hidden="true" />
            تلاش دوباره
          </Button>
        </div>
      </Card>
    );
  }

  const s = data.stats;

  const cards: {
    key: string;
    icon: LucideIcon;
    label: string;
    value: number;
    caption?: string;
    danger?: boolean;
  }[] = [
    {
      key: "products",
      icon: Package,
      label: "محصولات",
      value: s.totalProducts,
      caption: `${toFaDigits(s.activeProducts)} فعال، ${toFaDigits(s.inactiveProducts)} غیرفعال`,
    },
    { key: "customers", icon: Users, label: "مشتریان", value: s.totalCustomers },
    {
      key: "contacts",
      icon: MessageSquareText,
      label: "درخواست‌های تماس جدید",
      value: s.newContactRequests,
      caption: `مجموع: ${toFaDigits(s.totalContactRequests)}`,
      danger: true,
    },
    {
      key: "inquiries",
      icon: ClipboardList,
      label: "درخواست‌های خرید در انتظار",
      value: s.pendingInquiries,
      caption: `مجموع: ${toFaDigits(s.totalInquiries)}`,
      danger: true,
    },
    { key: "stories", icon: CirclePlay, label: "استوری‌ها", value: s.totalStories },
    { key: "videos", icon: Video, label: "ویدیوها", value: s.totalVideos },
    {
      key: "banners",
      icon: ImageIcon,
      label: "بنرهای فعال",
      value: s.activeBanners,
      caption: `مجموع: ${toFaDigits(s.totalBanners)}`,
    },
    { key: "favorites", icon: Heart, label: "علاقه‌مندی‌ها", value: s.totalFavorites },
  ];

  const chartSeries = [
    { key: "contacts", label: "تماس‌ها", color: "#1a56db" },
    { key: "inquiries", label: "استعلام‌های خرید", color: "#dc2626" },
    { key: "customers", label: "مشتریان جدید", color: "#0e9f6e" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Stat cards */}
      <section aria-label="آمار کلی فروشگاه">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.key} className="gap-3 p-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                      card.danger ? "bg-brand-red text-white" : "bg-brand-blue-soft text-accent-foreground"
                    }`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-2xl font-bold tabular-nums">{toFaDigits(card.value)}</span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium leading-5">{card.label}</span>
                  {card.caption ? (
                    <span className="text-muted-foreground text-xs leading-4">{card.caption}</span>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Trend chart */}
      <Card className="py-6">
        <CardHeader>
          <CardTitle>روند ۱۴ روز گذشته</CardTitle>
        </CardHeader>
        <CardContent>
          <div dir="ltr" className="w-full">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={data.trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  {chartSeries.map((series) => (
                    <linearGradient key={series.key} id={`grad-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={series.color} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={series.color} stopOpacity={0} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={32} />
                <Tooltip
                  formatter={(value: number | string, name: string) => [toFaDigits(value), name]}
                  labelStyle={{ fontFamily: "inherit", fontWeight: 600, color: "#111827" }}
                  contentStyle={{
                    fontFamily: "inherit",
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    direction: "rtl",
                    textAlign: "right",
                  }}
                />
                <Legend wrapperStyle={{ fontFamily: "inherit", fontSize: 12, direction: "rtl" }} />
                {chartSeries.map((series) => (
                  <Area
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    name={series.label}
                    stroke={series.color}
                    fill={`url(#grad-${series.key})`}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 3 }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Latest activity */}
      <section aria-label="آخرین فعالیت‌ها" className="grid gap-4 lg:grid-cols-2">
        <Card className="py-6">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">آخرین درخواست‌های تماس</CardTitle>
            <Button asChild variant="ghost" size="sm" className="text-primary">
              <Link href="/admin/contact-requests">مشاهده همه</Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.latestContacts.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">درخواست تماسی ثبت نشده است</p>
            ) : (
              data.latestContacts.map((contact) => {
                const status = statusInfo(contact.status);
                return (
                  <Link
                    key={contact.id}
                    href="/admin/contact-requests"
                    className="hover:bg-muted/50 flex flex-col gap-1 rounded-md border-b px-2 py-3 transition-colors last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="line-clamp-1 text-sm font-medium">{contact.subject}</span>
                      <Badge variant="secondary" className={`border-transparent ${status.className}`}>
                        {status.label}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
                      <span>
                        {contact.firstName} {contact.lastName}
                      </span>
                      <span>{faDateTime(contact.createdAt)}</span>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="py-6">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base">آخرین درخواست‌های خرید</CardTitle>
            <Button asChild variant="ghost" size="sm" className="text-primary">
              <Link href="/admin/purchase-inquiries">مشاهده همه</Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col">
            {data.latestInquiries.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">درخواست خریدی ثبت نشده است</p>
            ) : (
              data.latestInquiries.map((inquiry) => {
                const status = statusInfo(inquiry.status);
                return (
                  <Link
                    key={inquiry.id}
                    href="/admin/purchase-inquiries"
                    className="hover:bg-muted/50 flex flex-col gap-1 rounded-md border-b px-2 py-3 transition-colors last:border-b-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <span dir="ltr" className="font-bold">
                          {inquiry.code}
                        </span>
                        <span>{inquiry.customerName}</span>
                      </span>
                      <Badge variant="secondary" className={`border-transparent ${status.className}`}>
                        {status.label}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground flex items-center justify-between gap-2 text-xs">
                      <span>{toFaDigits(inquiry.items.length)} قلم کالا</span>
                      <span>{faDateTime(inquiry.createdAt)}</span>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>

      <AuditReport />
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="در حال بارگذاری داشبورد">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card key={i} className="gap-3 p-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="size-10 rounded-full" />
              <Skeleton className="h-8 w-14" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </Card>
        ))}
      </div>
      <Card className="py-6">
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[260px] w-full" />
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Card key={i} className="py-6">
            <CardHeader>
              <Skeleton className="h-5 w-44" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {Array.from({ length: 4 }).map((_, j) => (
                <Skeleton key={j} className="h-12 w-full" />
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
