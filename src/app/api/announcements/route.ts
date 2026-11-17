import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { assertSameOrigin, ok } from "@/lib/api";

/**
 * Public endpoint for the top promotional strip: returns currently visible
 * announcements (active + inside their optional time window).
 */
export async function GET(req: NextRequest) {
  if (!assertSameOrigin(req)) return ok({ items: [] });

  const now = new Date();
  const items = await db.announcement.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
        { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true, text: true, shortText: true, linkUrl: true },
    take: 8,
  });

  return ok({ items });
}
