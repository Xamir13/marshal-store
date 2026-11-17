import { PackageSearch } from "lucide-react";

export function EmptyState({
  title = "موردی یافت نشد",
  description = "در حال حاضر موردی برای نمایش وجود ندارد.",
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/40 px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
        <PackageSearch className="size-7" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      <p className="mt-1 max-w-md text-helper">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
