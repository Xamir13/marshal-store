"use client";

import Image from "next/image";

/** Uses the store's supplied brand mark instead of a generic globe placeholder. */
export function WebsiteBrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/marshal-logo-icon.png"
      alt=""
      aria-hidden
      width={24}
      height={24}
      sizes="24px"
      className={className ?? "size-5 object-contain"}
    />
  );
}
