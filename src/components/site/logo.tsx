import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Shared BLUE HOME logo used by the storefront, customer area and admin panel. */
export function Logo({
  className,
  compact = false,
  priority = false,
}: {
  className?: string;
  compact?: boolean;
  priority?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="بلو هوم - صفحه اصلی"
      className={cn("relative flex shrink-0 items-center", className)}
    >
      <Image
        src="/brand/blue-home-logo-transparent.png"
        alt="لوگوی بلو هوم"
        width={256}
        height={172}
        priority={priority}
        sizes={compact ? "88px" : "(max-width: 768px) 116px, 132px"}
        className={compact ? "h-auto w-[88px] sm:w-24" : "h-auto w-[116px] sm:w-[132px]"}
      />
    </Link>
  );
}
