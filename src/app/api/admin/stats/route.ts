import { db } from "@/lib/db";
import { requireApiAdmin } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

/** Dashboard overview statistics. */
export async function GET() {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const [
    totalProducts,
    activeProducts,
    inactiveProducts,
    totalCustomers,
    newContactRequests,
    totalContactRequests,
    pendingInquiries,
    totalInquiries,
    totalStories,
    totalVideos,
    activeBanners,
    totalBanners,
    totalFavorites,
  ] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { isActive: true } }),
    db.product.count({ where: { isActive: false } }),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.contactRequest.count({ where: { status: "NEW" } }),
    db.contactRequest.count(),
    db.purchaseInquiry.count({ where: { status: { in: ["NEW", "IN_PROGRESS"] } } }),
    db.purchaseInquiry.count(),
    db.story.count(),
    db.video.count(),
    db.banner.count({ where: { isActive: true } }),
    db.banner.count(),
    db.favorite.count(),
  ]);

  // 14-day trend data for the dashboard chart.
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const [contactRows, inquiryRows, customerRows] = await Promise.all([
    db.contactRequest.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.purchaseInquiry.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    db.user.findMany({ where: { createdAt: { gte: since }, role: "CUSTOMER" }, select: { createdAt: true } }),
  ]);

  const days: { date: string; label: string; contacts: number; inquiries: number; customers: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    days.push({
      date: key,
      label: new Intl.DateTimeFormat("fa-IR", { month: "short", day: "numeric" }).format(d),
      contacts: 0,
      inquiries: 0,
      customers: 0,
    });
  }
  const dayMap = new Map(days.map((d) => [d.date, d]));
  for (const row of contactRows) {
    const entry = dayMap.get(row.createdAt.toISOString().slice(0, 10));
    if (entry) entry.contacts += 1;
  }
  for (const row of inquiryRows) {
    const entry = dayMap.get(row.createdAt.toISOString().slice(0, 10));
    if (entry) entry.inquiries += 1;
  }
  for (const row of customerRows) {
    const entry = dayMap.get(row.createdAt.toISOString().slice(0, 10));
    if (entry) entry.customers += 1;
  }

  const [latestContacts, latestInquiries] = await Promise.all([
    db.contactRequest.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
    db.purchaseInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { items: true } }),
  ]);

  return ok({
    stats: {
      totalProducts,
      activeProducts,
      inactiveProducts,
      totalCustomers,
      newContactRequests,
      totalContactRequests,
      pendingInquiries,
      totalInquiries,
      totalStories,
      totalVideos,
      activeBanners,
      totalBanners,
      totalFavorites,
    },
    trend: days,
    latestContacts,
    latestInquiries,
  });
}
