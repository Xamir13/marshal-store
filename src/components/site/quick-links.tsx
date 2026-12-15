"use client";

import Link from "next/link";
import {
  BadgePercent,
  Heart,
  Percent,
  Sparkles,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { QuickLink } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  zap: Zap,
  "trending-up": TrendingUp,
  "badge-percent": BadgePercent,
  sparkles: Sparkles,
  percent: Percent,
  heart: Heart,
  star: Sparkles,
};

const PROMO_KEYWORDS = ["offer", "deal", "discount", "percent", "zap"];

function getQuickLinkMotionClass(href: string): string | undefined {
  if (href.includes("/daily-deals")) return "quick-link-icon--flash";
  if (href.includes("/best-sellers")) return "quick-link-icon--bestseller";
  if (href.includes("/offers")) return "quick-link-icon--offer";
  if (href.includes("/new-arrivals")) return "quick-link-icon--new";
  if (href.includes("flag=discount")) return "quick-link-icon--discount";
  if (href.includes("flag=popular")) return "quick-link-icon--popular";
  return undefined;
}


export function QuickLinksSection({ links }: { links: QuickLink[] }) {
  if (links.length === 0) return null;

  return (
    <section aria-label="دسترسی سریع">
      {/* Compact 4-per-row grid on phones; airy grids from sm up. */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-6">
        {links.map((link) => {
          const Icon = ICONS[link.icon ?? ""] ?? Zap;
          const isPromo = PROMO_KEYWORDS.some((k) => link.href.includes(k) || link.icon === k);
          return (
            <Link
              key={`${link.title}-${link.href}`}
              href={link.href}
              className="quick-link-card group flex touch-manipulation flex-col items-center gap-1.5 rounded-xl border bg-card p-2 text-center shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-md sm:gap-2 sm:p-3"
            >
              <span
                className={cn(
                  "grid size-10 place-items-center rounded-full transition-colors sm:size-11",
                  isPromo
                    ? "bg-brand-red-soft text-brand-red group-hover:bg-brand-red group-hover:text-white"
                    : "bg-brand-blue-soft text-primary group-hover:bg-primary group-hover:text-white"
                )}
              >
                <Icon className={cn("quick-link-icon size-4.5 sm:size-5", getQuickLinkMotionClass(link.href))} aria-hidden />
              </span>
              <span className="text-[11px] font-bold leading-4 sm:text-xs">{link.title}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
