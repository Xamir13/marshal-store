import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * RTL primitive for BLUE HOME — Persian text direction control.
 *
 * The store's rule: Persian text must read right-to-left and be right-aligned.
 * Navigation across the store (product info tabs, account menus, admin
 * sidebar) is intentionally TEXT-ONLY, so a single wrapper is all that is
 * needed: `direction: rtl` + `text-align: right`, independent of any flex
 * container direction.
 */
export function FaText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span dir="rtl" className={cn("min-w-0 text-right", className)}>
      {children}
    </span>
  );
}
