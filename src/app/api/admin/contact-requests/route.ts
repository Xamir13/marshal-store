import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

const STATUSES = ["NEW", "IN_PROGRESS", "ANSWERED", "CLOSED"];

/** GET: all contact requests with status/date/search filters. */
export async function GET(req: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const status = sp.get("status") ?? "";
  const from = sp.get("from");
  const to = sp.get("to");
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(sp.get("pageSize") ?? "20", 10) || 20, 1), 100);

  const where: Record<string, unknown> = {};
  if (status && STATUSES.includes(status)) where.status = status;
  if (q) {
    where.OR = [
      { firstName: { contains: q } },
      { lastName: { contains: q } },
      { phone: { contains: q } },
      { subject: { contains: q } },
      { code: { contains: q } },
    ];
  }
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
    };
  }

  const [total, items] = await Promise.all([
    db.contactRequest.count({ where }),
    db.contactRequest.findMany({
      where,
      include: { notes: { orderBy: { createdAt: "desc" }, take: 10 } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return ok({ items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
}
