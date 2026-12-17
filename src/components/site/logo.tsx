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
        src="/brand/blue-home-logo.webp"
        alt="لوگوی بلو هوم"
        width={1529}
        height={1029}
        priority={priority}
        sizes={compact ? "80px" : "(max-width: 768px) 90px, 112px"}
        className={compact ? "h-9 w-auto sm:h-10" : "h-12 w-auto sm:h-14"}
      />
    </Link>
  );
}
