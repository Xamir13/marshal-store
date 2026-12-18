import Image from "next/image";

/** Uses the BLUE HOME brand logo instead of a generic globe placeholder. */
export function WebsiteBrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/blue-home-logo-transparent.png"
      alt=""
      aria-hidden
      width={256}
      height={172}
      sizes="24px"
      className={className ?? "size-5 object-contain"}
    />
  );
}
