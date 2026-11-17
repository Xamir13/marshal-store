"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BadgePercent, ChevronLeft, Megaphone } from "lucide-react";

/**
 * Top promotional strip above the main header (تخفیف‌ها / پیشنهادهای ویژه).
 * Content comes from the database (announcements), rotates between active
 * messages, is clickable and fully RTL with a compact mobile variant.
 */
interface PromoItem {
  id: string;
  text: string;
  shortText: string | null;
  linkUrl: string | null;
}

const ROTATE_MS = 6000;
const REFRESH_MS = 5 * 60 * 1000;

export function PromoBar() {
  const [items, setItems] = useState<PromoItem[]>([]);
  const [index, setIndex] = useState(0);
  const [isNarrow, setIsNarrow] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setIsNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => {
      mounted.current = false;
      mq.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/announcements", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && Array.isArray(data.items)) {
          setItems(data.items);
          setIndex(0);
        }
      } catch {
        // promo bar stays hidden on failure — never blocks the header
      }
    }
    void load();
    const interval = setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const rotating = items.length > 1;

  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, ROTATE_MS);
    return () => clearInterval(timer);
  }, [rotating, items.length]);

  if (items.length === 0) return null;

  const current = items[Math.min(index, items.length - 1)];
  const message = (isNarrow && current.shortText ? current.shortText : current.text).trim();
  const Icon = rotating ? Megaphone : BadgePercent;
  const inner = (
    <span className="mx-auto flex min-w-0 max-w-7xl items-center justify-center gap-2 px-4">
      <Icon className="size-3.5 shrink-0 text-brand-red sm:size-4" aria-hidden />
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${current.id}-${index}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="min-w-0 truncate text-[12px] font-medium leading-5 sm:text-[13px]"
        >
          {message}
        </motion.span>
      </AnimatePresence>
      {current.linkUrl && (
        <ChevronLeft className="size-3.5 shrink-0 opacity-80" aria-hidden />
      )}
    </span>
  );

  return (
    <div
      dir="rtl"
      role="region"
      aria-label="اطلاعیه‌های فروشگاه"
      className="bg-gradient-to-l from-[#0f3fa8] via-[#1a56db] to-[#1246b8] text-white shadow-sm"
    >
      {current.linkUrl ? (
        <Link
          href={current.linkUrl}
          aria-label={message}
          className="group flex h-9 items-center transition-colors hover:bg-white/10 sm:h-10"
        >
          {inner}
        </Link>
      ) : (
        <div className="flex h-9 items-center sm:h-10">{inner}</div>
      )}
    </div>
  );
}
