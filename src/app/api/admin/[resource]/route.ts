import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { ADMIN_RESOURCES } from "@/lib/admin-resources";
import { ensureUniqueSlug } from "@/lib/slug";
import { assertSameOrigin, fail, firstIssueMessage, ok } from "@/lib/api";

type Ctx = { params: Promise<{ resource: string }> };

function resolve(resource: string) {
  const config = ADMIN_RESOURCES[resource];
  if (!config) return null;
  const delegate = (db as unknown as Record<string, any>)[config.model];
  if (!delegate) return null;
  return { config, delegate };
}

function slugResource(resource: string): boolean {
  return (
    resource === "products" ||
    resource === "categories" ||
    resource === "brands" ||
    resource === "buying-guides"
  );
}

/** Sync the product gallery from a plain array of image URLs. */
async function syncProductImages(productId: string, images?: string[]) {
  if (!Array.isArray(images)) return;
  await db.productImage.deleteMany({ where: { productId } });
  if (images.length > 0) {
    await db.productImage.createMany({
      data: images
        .filter((url) => typeof url === "string" && url.trim())
        .map((url, index) => ({ productId, url: url.trim(), sortOrder: index })),
    });
  }
}

/** GET: paginated + searchable resource list. */
export async function GET(req: NextRequest, ctx: Ctx) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { resource } = await ctx.params;
  const resolved = resolve(resource);
  if (!resolved) return fail("منبع مورد نظر یافت نشد", 404);
  const { config, delegate } = resolved;

  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const all = sp.get("all") === "1";
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(sp.get("pageSize") ?? "20", 10) || 20, 1), 100);

  const where: Record<string, any> = {};
  if (q && config.searchFields.length > 0) {
    where.OR = config.searchFields.map((field) => ({ [field]: { contains: q } }));
  }

  const total = await delegate.count({ where });

  const findArgs: Record<string, any> = {
    where,
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    ...(config.include ? { include: config.include } : {}),
  };
  if (!all) {
    findArgs.skip = (page - 1) * pageSize;
    findArgs.take = pageSize;
  }
  const items = await delegate.findMany(findArgs);

  return ok({
    items,
    total,
    page,
    pageSize: all ? total : pageSize,
    totalPages: all ? 1 : Math.max(1, Math.ceil(total / pageSize)),
  });
}

/** POST: create a resource item. */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { resource } = await ctx.params;
  const resolved = resolve(resource);
  if (!resolved) return fail("منبع مورد نظر یافت نشد", 404);
  const { config, delegate } = resolved;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = (config.createSchema as any).safeParse(body);
  if (!parsed.success) return fail(firstIssueMessage(parsed.error), 422);
  const data: Record<string, any> = { ...parsed.data };
  const { images, ...rest } = data;

  if (slugResource(resource)) {
    rest.slug = await ensureUniqueSlug(config.model, rest.title ?? "item", rest.slug);
  }

  try {
    const created = await delegate.create({ data: rest, ...(config.include ? { include: config.include } : {}) });
    if (resource === "products" && Array.isArray(images)) {
      await syncProductImages(created.id, images);
      if (!created.mainImage && images.length > 0) {
        const updated = await delegate.update({
          where: { id: created.id },
          data: { mainImage: images[0] },
          ...(config.include ? { include: config.include } : {}),
        });
        await logAudit(admin.id, "create", config.model, created.id, { title: created.title });
        return ok(updated, 201);
      }
    }
    await logAudit(admin.id, "create", config.model, created.id, { title: created.title });
    return ok(created, 201);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return fail("مقدار فیلد یکتا تکراری است (slug یا عنوان)", 409);
    }
    throw error;
  }
}
