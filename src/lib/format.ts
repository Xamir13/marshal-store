import { format, formatDistanceToNow } from "date-fns";

const TEHRAN_TZ = "Asia/Tehran";

/** Persian (Jalali) date, e.g. «۱۲ آبان ۱۴۰۳». */
export function faDate(date: Date | string | number | null | undefined): string {
  if (!date) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeZone: TEHRAN_TZ,
    }).format(new Date(date));
  } catch {
    return format(new Date(date), "yyyy-MM-dd");
  }
}

/** Persian (Jalali) date + time. */
export function faDateTime(
  date: Date | string | number | null | undefined
): string {
  if (!date) return "-";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: TEHRAN_TZ,
    }).format(new Date(date));
  } catch {
    return format(new Date(date), "yyyy-MM-dd HH:mm");
  }
}

/** Relative Persian time («۳ روز پیش»). */
export function faRelative(date: Date | string | number | null | undefined): string {
  if (!date) return "-";
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true, locale: undefined });
  } catch {
    return faDate(date);
  }
}

/** Convert ASCII digits to Persian digits (belt & suspenders next to FaNum font). */
export function toFaDigits(value: string | number): string {
  const map = "۰۱۲۳۴۵۶۷۸۹";
  return String(value).replace(/\d/g, (d) => map[Number(d)]);
}
