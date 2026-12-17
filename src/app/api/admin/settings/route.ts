import { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { assertSameOrigin, fail, ok } from "@/lib/api";
import { getSiteSettings, getSocialLinks, rebrandStoreText } from "@/lib/settings";

const opt = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max).nullable().optional()
  );

const settingsSchema = z.object({
  aboutUs: opt(10000),
  contactPhone: opt(30),
  address: opt(500),
  email: opt(120),
  footerText: opt(1000),
  quickLinks: z
    .array(
      z.object({
        title: z.string().trim().min(2, "عنوان میانبر باید حداقل ۲ حرف باشد").max(60),
        href: z.string().trim().min(1, "آدرس میانبر الزامی است").max(300),
        icon: z.string().trim().max(40).optional().nullable(),
      })
    )
    .max(12)
    .optional(),
  social: z
    .array(
      z.object({
        platform: z.string().trim().min(2, "نام پلتفرم الزامی است").max(60),
        url: z.string().trim().min(4, "آدرس شبکه اجتماعی نامعتبر است").max(500),
        icon: opt(60),
        sortOrder: z.coerce.number().int().min(0).max(999).default(0),
        isActive: z.boolean().default(true),
      })
    )
    .max(20)
    .optional(),
  guides: z
    .array(
      z.object({
        title: z.string().trim().min(2, "عنوان راهنما الزامی است").max(150),
        content: z.string().trim().min(10, "متن راهنما باید حداقل ۱۰ حرف باشد").max(10000),
        sortOrder: z.coerce.number().int().min(0).max(999).default(0),
        isActive: z.boolean().default(true),
      })
    )
    .max(50)
    .optional(),
});

/** GET: everything the settings page needs. */
export async function GET() {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  const [settings, social, guides] = await Promise.all([
    getSiteSettings(),
    getSocialLinks(false),
    db.buyingGuide.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] }),
  ]);
  const brandedGuides = guides.map((guide) => ({
    ...guide,
    title: rebrandStoreText(guide.title) ?? guide.title,
    content: rebrandStoreText(guide.content) ?? guide.content,
  }));
  return ok({ settings, social, guides: brandedGuides });
}

/** PUT: update settings + replace social links & buying guides wholesale. */
export async function PUT(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);
  const data = parsed.data;

  await db.siteSettings.upsert({
    where: { id: 1 },
    update: {
      aboutUs: data.aboutUs ?? undefined,
      contactPhone: data.contactPhone ?? undefined,
      address: data.address ?? undefined,
      email: data.email ?? undefined,
      footerText: data.footerText ?? undefined,
      quickLinks: data.quickLinks ? JSON.stringify(data.quickLinks) : undefined,
    },
    create: {
      id: 1,
      aboutUs: data.aboutUs ?? null,
      contactPhone: data.contactPhone ?? null,
      address: data.address ?? null,
      email: data.email ?? null,
      footerText: data.footerText ?? null,
      quickLinks: data.quickLinks ? JSON.stringify(data.quickLinks) : null,
    },
  });

  if (data.social) {
    await db.$transaction([
      db.socialLink.deleteMany(),
      db.socialLink.createMany({ data: data.social }),
    ]);
  }

  if (data.guides) {
    await db.$transaction([
      db.buyingGuide.deleteMany(),
      db.buyingGuide.createMany({ data: data.guides }),
    ]);
  }

  await logAudit(admin.id, "update_settings", "siteSettings", "1");
  return ok({ success: true });
}
