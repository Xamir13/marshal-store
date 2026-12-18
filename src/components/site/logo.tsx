import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Shared BLUE HOME logo used by the storefront, customer area and admin panel. */
export function Logo({
  className,
  compact = false,
  priority = false,
  homeHeaderOnly = false,
}: {
  className?: string;
  compact?: boolean;
  priority?: boolean;
  /** Icon-only lockup reserved for the top-right logo on the storefront homepage. */
  homeHeaderOnly?: boolean;
}) {
  const src = homeHeaderOnly
    ? "/brand/blue-home-home-header.svg"
    : "/brand/blue-home-logo.svg";

  return (
    <Link
      href="/"
      aria-label="بلو هوم - صفحه اصلی"
      className={cn("relative flex shrink-0 items-center", className)}
    >
      <Image
        src={src}
        alt={homeHeaderOnly ? "نشان تصویری بلو هوم" : "لوگوی بلو هوم"}
        width={homeHeaderOnly ? 296 : 256}
        height={homeHeaderOnly ? 202 : 176}
        priority={priority}
        sizes={
          homeHeaderOnly
            ? "(max-width: 640px) 78px, (max-width: 1024px) 88px, 104px"
            : compact
              ? "88px"
              : "(max-width: 768px) 116px, 132px"
        }
        className={
          homeHeaderOnly
            ? "h-auto w-[78px] sm:w-[88px] lg:w-[104px]"
            : compact
              ? "h-auto w-[88px] sm:w-24"
              : "h-auto w-[116px] sm:w-[132px]"
        }
      />
    </Link>
  );
}
