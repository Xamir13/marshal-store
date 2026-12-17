import Image from "next/image";

/** Uses the BLUE HOME brand logo instead of a generic globe placeholder. */
export function WebsiteBrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/blue-home-logo.webp"
      alt=""
      aria-hidden
      width={1529}
      height={1029}
      sizes="24px"
      className={className ?? "size-5 object-contain"}
    />
  );
}
