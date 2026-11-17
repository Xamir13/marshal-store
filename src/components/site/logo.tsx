import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official MARSHALL brand logo (uploaded artwork, transparent background).
 * The standalone «Marshal Logo with Red Swoosh» file is the authoritative
 * asset; variants live under /public/brand and must never be redrawn.
 */
export function Logo({
  className,
  compact = false,
  priority = false,
}: {
  className?: string;
  /** Icon-only mark for tight spaces (mobile admin shell, loading screens). */
  compact?: boolean;
  /** Eager-load the logo on above-the-fold screens (home header). */
  priority?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="فروشگاه مارشال - صفحه اصلی"
      className={cn("relative flex shrink-0 items-center", className)}
    >
      {compact ? (
        <Image
          src="/brand/marshal-logo-icon.png"
          alt="لوگوی مارشال"
          width={744}
          height={280}
          priority={priority}
          className="h-8 w-auto sm:h-9"
        />
      ) : (
        <Image
          src="/brand/marshal-logo.png"
          alt="لوگوی مارشال"
          width={1200}
          height={442}
          priority={priority}
          sizes="(max-width: 768px) 112px, 132px"
          className="h-9 w-auto sm:h-11"
        />
      )}
    </Link>
  );
}
