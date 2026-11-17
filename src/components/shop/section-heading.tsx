import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function SectionHeading({
  title,
  subtitle,
  href,
  linkLabel = "مشاهده همه",
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
      <div>
        <h2 className="text-section-title">{title}</h2>
        {subtitle && <p className="mt-1 text-helper">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-accent-foreground"
        >
          {linkLabel}
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
