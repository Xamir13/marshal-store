import Image from "next/image";

/** Uses the store's supplied brand mark instead of a generic globe placeholder. */
export function WebsiteBrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/icon-192.png"
      alt=""
      aria-hidden
      width={192}
      height={192}
      sizes="24px"
      className={className ?? "size-5 object-contain"}
    />
  );
}
