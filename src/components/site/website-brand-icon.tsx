import Image from "next/image";

/** Uses the BLUE HOME brand logo instead of a generic globe placeholder. */
export function WebsiteBrandIcon({ className }: { className?: string }) {
  return (
    <Image
      src="/brand/blue-home-favicon.svg"
      alt=""
      aria-hidden
      width={256}
      height={256}
      sizes="24px"
      className={className ?? "size-5 object-contain"}
    />
  );
}
