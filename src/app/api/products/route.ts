import { NextRequest } from "next/server";
import { queryProducts, type ProductFlag } from "@/lib/products";
import { ok } from "@/lib/api";

const VALID_FLAGS: ProductFlag[] = [
  "featured",
  "best-seller",
  "daily-deal",
  "special-offer",
  "new-arrival",
  "popular",
  "discount",
];

/** Public product listing API used by client-side filtered views. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const flagParam = sp.get("flag");
  const flag = flagParam && VALID_FLAGS.includes(flagParam as ProductFlag)
    ? (flagParam as ProductFlag)
    : null;

  const sortParam = sp.get("sort");
  const sort =
    sortParam === "oldest" || sortParam === "title" || sortParam === "popular"
      ? sortParam
      : "newest";

  const result = await queryProducts({
    q: sp.get("q") ?? undefined,
    categorySlug: sp.get("category") ?? undefined,
    brandSlug: sp.get("brand") ?? undefined,
    flag,
    sort,
    page: parseInt(sp.get("page") ?? "1", 10) || 1,
    pageSize: parseInt(sp.get("pageSize") ?? "12", 10) || 12,
  });

  return ok(result);
}
