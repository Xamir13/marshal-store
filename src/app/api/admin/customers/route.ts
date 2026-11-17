import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

/**
 * GET: customer list with search by name/phone.
 * Passwords and password hashes are NEVER selected or returned.
 */
export async function GET(req: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(sp.get("pageSize") ?? "20", 10) || 20, 1), 100);

  const where = {
    role: "CUSTOMER",
    ...(q
      ? {
          OR: [
            { firstName: { contains: q } },
            { lastName: { contains: q } },
            { phone: { contains: q } },
          ],
        }
      : {}),
  };

  const [total, customers] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isDisabled: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { favorites: true, inquiries: true, contactRequests: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return ok({ items: customers, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) });
}
