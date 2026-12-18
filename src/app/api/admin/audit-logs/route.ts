import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";

const CATEGORY_ACTIONS: Record<string, string[]> = {
  auth: ["AUTH_LOGIN", "AUTH_LOGIN_FAILED", "AUTH_LOGOUT"],
  commerce: [
    "PURCHASE_REQUEST_SUBMITTED",
    "CART_ITEM_ADDED",
    "CART_ITEM_QUANTITY_CHANGED",
    "CART_ITEM_REMOVED",
    "FAVORITE_ADDED",
    "FAVORITE_REMOVED",
  ],
  support: ["CONTACT_REQUEST_SUBMITTED", "SUPPORT_MESSAGE_SENT", "SUPPORT_ADMIN_REPLY"],
  account: [
    "CUSTOMER_REGISTERED",
    "ACCOUNT_SELF_DELETED",
    "AUTH_PASSWORD_CHANGED",
    "reset_customer_password",
    "disable_customer",
    "enable_customer",
  ],
  content: ["create", "update", "delete", "upload", "add_note", "update_settings"],
  admin: ["create", "update", "delete", "upload", "add_note", "update_settings"],
};

const ACTION_LABELS: Record<string, string> = {
  AUTH_LOGIN: "ورود به سامانه",
  AUTH_LOGIN_FAILED: "تلاش ناموفق برای ورود",
  AUTH_LOGOUT: "خروج از سامانه",
  CUSTOMER_REGISTERED: "ثبت‌نام مشتری",
  PURCHASE_REQUEST_SUBMITTED: "ثبت درخواست خرید",
  CONTACT_REQUEST_SUBMITTED: "ثبت درخواست تماس",
  CART_ITEM_ADDED: "افزودن به سبد خرید",
  CART_ITEM_QUANTITY_CHANGED: "تغییر تعداد سبد خرید",
  CART_ITEM_REMOVED: "حذف از سبد خرید",
  FAVORITE_ADDED: "افزودن به علاقه‌مندی‌ها",
  FAVORITE_REMOVED: "حذف از علاقه‌مندی‌ها",
  SUPPORT_MESSAGE_SENT: "ارسال پیام به پشتیبانی",
  SUPPORT_ADMIN_REPLY: "پاسخ مدیر در پشتیبانی",
  ACCOUNT_SELF_DELETED: "حذف حساب کاربری",
  reset_customer_password: "بازنشانی رمز مشتری",
  disable_customer: "مسدودسازی حساب مشتری",
  enable_customer: "فعال‌سازی حساب مشتری",
  create: "ایجاد مورد جدید",
  update: "ویرایش اطلاعات",
  delete: "حذف اطلاعات",
  upload: "بارگذاری فایل",
  add_note: "ثبت یادداشت داخلی",
  update_settings: "تغییر تنظیمات فروشگاه",
  delete_purchase_inquiry: "حذف درخواست خرید",
  delete_contact_request: "حذف درخواست تماس",
};

const ENTITY_LABELS: Record<string, string> = {
  Authentication: "احراز هویت",
  User: "حساب کاربری",
  Product: "محصولات",
  ProductImage: "تصویر محصول",
  Category: "دسته‌بندی‌ها",
  Brand: "برندها",
  Banner: "بنرها",
  Story: "استوری‌ها",
  Video: "ویدیوها",
  PurchaseInquiry: "درخواست‌های خرید",
  ContactRequest: "درخواست‌های تماس",
  Cart: "سبد خرید",
  CartItem: "اقلام سبد خرید",
  Favorite: "علاقه‌مندی‌ها",
  SupportMessage: "چت پشتیبانی",
  SupportConversation: "گفت‌وگوهای پشتیبانی",
  media: "رسانه‌ها",
  productImage: "تصاویر محصولات",
  siteSettings: "تنظیمات سایت",
  BuyingGuide: "راهنمای خرید",
  SocialLink: "شبکه‌های اجتماعی",
  Announcement: "اعلان‌ها",
};

function parseDetails(value: string | null): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : {};
  } catch {
    return {};
  }
}

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function tehranStartOfToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "01";
  return new Date(get("year") + "-" + get("month") + "-" + get("day") + "T00:00:00+03:30");
}

export async function GET(req: NextRequest) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const searchParams = req.nextUrl.searchParams;
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const isExport = searchParams.get("export") === "1";
  const limit = isExport
    ? Math.min(5000, Math.max(1, Number.parseInt(searchParams.get("limit") ?? "5000", 10) || 5000))
    : Math.min(100, Math.max(10, Number.parseInt(searchParams.get("limit") ?? "20", 10) || 20));
  const search = (searchParams.get("search") ?? "").trim().slice(0, 100);
  const category = searchParams.get("category") ?? "all";
  const role = searchParams.get("role") ?? "all";
  const result = searchParams.get("result") ?? "all";
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const and: Record<string, unknown>[] = [];
  if (category !== "all" && CATEGORY_ACTIONS[category]) {
    and.push({ action: { in: CATEGORY_ACTIONS[category] } });
  }
  if (role === "GUEST") {
    and.push({ userId: null });
  } else if (role === "ADMIN" || role === "CUSTOMER") {
    and.push({ user: { is: { role } } });
  }
  if (result === "FAILURE") {
    and.push({
      OR: [
        { action: "AUTH_LOGIN_FAILED" },
        { details: { contains: '"result":"FAILURE"' } },
      ],
    });
  } else if (result === "SUCCESS") {
    and.push({
      AND: [
        { action: { not: "AUTH_LOGIN_FAILED" } },
        { NOT: { details: { contains: '"result":"FAILURE"' } } },
      ],
    });
  }
  if (from) {
    const fromDate = new Date(from + "T00:00:00.000Z");
    if (!Number.isNaN(fromDate.getTime())) and.push({ createdAt: { gte: fromDate } });
  }
  if (to) {
    const toDate = new Date(to + "T00:00:00.000Z");
    if (!Number.isNaN(toDate.getTime())) {
      toDate.setUTCDate(toDate.getUTCDate() + 1);
      and.push({ createdAt: { lt: toDate } });
    }
  }
  if (search) {
    and.push({
      OR: [
        { action: { contains: search, mode: "insensitive" } },
        { entity: { contains: search, mode: "insensitive" } },
        { entityId: { contains: search, mode: "insensitive" } },
        { details: { contains: search, mode: "insensitive" } },
        { user: { is: { firstName: { contains: search, mode: "insensitive" } } } },
        { user: { is: { lastName: { contains: search, mode: "insensitive" } } } },
        { user: { is: { phone: { contains: search, mode: "insensitive" } } } },
      ],
    });
  }

  const where = and.length ? { AND: and } : {};
  const skip = isExport ? 0 : (page - 1) * limit;
  const [total, rows, failed, today] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take: limit,
      include: { user: { select: { firstName: true, lastName: true, role: true } } },
    }),
    db.auditLog.count({
      where: {
        AND: [
          ...and,
          {
            OR: [
              { action: "AUTH_LOGIN_FAILED" },
              { details: { contains: '"result":"FAILURE"' } },
            ],
          },
        ],
      },
    }),
    db.auditLog.count({
      where: {
        AND: [
          ...and,
          { createdAt: { gte: tehranStartOfToday() } },
        ],
      },
    }),
  ]);

  const items = rows.map((row) => {
    const details = parseDetails(row.details);
    const actorRole = row.user?.role === "ADMIN" || row.user?.role === "CUSTOMER"
      ? row.user.role
      : (textValue(details.actorRole) === "ADMIN" || textValue(details.actorRole) === "CUSTOMER"
          ? textValue(details.actorRole)
          : "GUEST");
    const fallbackName = [textValue(details.firstName), textValue(details.lastName)].filter(Boolean).join(" ");
    const actorName = row.user
      ? [row.user.firstName, row.user.lastName].filter(Boolean).join(" ")
      : textValue(details.actorName) || fallbackName || "کاربر مهمان";
    const failedEvent = row.action === "AUTH_LOGIN_FAILED" || details.result === "FAILURE";
    const pieces = [
      textValue(details.code),
      textValue(details.title),
      textValue(details.subject),
      textValue(details.productTitle),
      typeof details.itemCount === "number" ? details.itemCount + " قلم کالا" : "",
      typeof details.quantity === "number" ? "تعداد " + details.quantity : "",
      textValue(details.summary),
    ].filter(Boolean);
    const summary = pieces.join(" · ") || (failedEvent ? "ورود با اطلاعات نامعتبر" : "عملیات در سامانه ثبت شد");
    return {
      id: row.id,
      action: row.action,
      actionLabel: ACTION_LABELS[row.action] ?? row.action,
      entity: row.entity,
      entityLabel: ENTITY_LABELS[row.entity] ?? row.entity,
      entityId: row.entityId,
      actorName,
      actorRole,
      result: failedEvent ? "FAILURE" : "SUCCESS",
      summary: summary.slice(0, 420),
      createdAt: row.createdAt.toISOString(),
    };
  });

  return ok({
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    stats: {
      total,
      success: Math.max(0, total - failed),
      failed,
      today,
    },
  });
}


/** DELETE: clear every audit-log record (admin only, independent of filters). */
export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);

  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const deleted = await db.auditLog.deleteMany({});
  return ok({ success: true, deletedCount: deleted.count });
}
