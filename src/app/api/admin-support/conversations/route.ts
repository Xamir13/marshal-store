import { NextRequest } from "next/server";
import { requireApiAdmin } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { listConversations } from "@/app/api/support/_data";

/**
 * GET: paginated support conversations for the admin inbox.
 * Search joins the customer (name/phone); filters by status; ordered by
 * most recent activity. Mounted at /api/admin-support to avoid the
 * /api/admin/[resource] catch-all.
 */
export async function GET(req: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const status = sp.get("status") ?? "";
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(sp.get("pageSize") ?? "20", 10) || 20, 1), 50);

  const { items, total } = await listConversations({ q, status, page, pageSize });

  return ok({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
