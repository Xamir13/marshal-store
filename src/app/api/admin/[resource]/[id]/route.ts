import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireApiAdmin, logAudit } from "@/lib/auth";
import { ADMIN_RESOURCES } from "@/lib/admin-resources";
import { ensureUniqueSlug } from "@/lib/slug";
import { assertSameOrigin, fail, ok } from "@/lib/api";

type Ctx = { params: Promise<{ resource: string; id: string }> };

function resolve(resource: string) {
  const config = ADMIN_RESOURCES[resource];
  if (!config) return null;
  const delegate = (db as unknown as Record<string, any>)[config.model];
  if (!delegate) return null;
  return { config, delegate };
}

function slugResource(resource: string): boolean {
  return resource === "products" || resource === "categories" || resource === "brands";
}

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

/** GET: single item with relations. */
export async function GET(_req: NextRequest, ctx: Ctx) {
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { resource, id } = await ctx.params;
  const resolved = resolve(resource);
  if (!resolved) return fail("منبع مورد نظر یافت نشد", 404);
  const item = await resolved.delegate.findUnique({
    where: { id },
    ...(resolved.config.include ? { include: resolved.config.include } : {}),
  });
  if (!item) return fail("مورد یافت نشد", 404);
  return ok(item);
}

/** PATCH: update an item. */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { resource, id } = await ctx.params;
  const resolved = resolve(resource);
  if (!resolved) return fail("منبع مورد نظر یافت نشد", 404);
  const { config, delegate } = resolved;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  const parsed = (config.updateSchema as any).safeParse(body);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "اطلاعات نامعتبر است", 422);
  const data: Record<string, any> = { ...parsed.data };
  const { images, ...rest } = data;
  delete rest.id;

  if (slugResource(resource) && typeof rest.slug === "string" && rest.slug.trim()) {
    rest.slug = await ensureUniqueSlug(config.model, rest.title ?? "item", rest.slug, id);
  } else if (slugResource(resource)) {
    delete rest.slug; // keep stable URLs unless explicitly changed
  }

  try {
    let updated = await delegate.update({
      where: { id },
      data: rest,
      ...(config.include ? { include: config.include } : {}),
    });
    if (resource === "products" && Array.isArray(images)) {
      await syncProductImages(id, images);
      if (images.length > 0 && !updated.mainImage) {
        updated = await delegate.update({
          where: { id },
          data: { mainImage: images[0] },
          ...(config.include ? { include: config.include } : {}),
        });
      }
    }
    await logAudit(admin.id, "update", config.model, id, rest);
    return ok(updated);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return fail("مقدار فیلد یکتا تکراری است (slug یا عنوان)", 409);
    }
    if (error?.code === "P2025") return fail("مورد یافت نشد", 404);
    throw error;
  }
}

/** DELETE: remove an item (relations cascade per schema). */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const admin = await requireApiAdmin();
  if (!admin) return fail("دسترسی غیرمجاز", 403);
  const { resource, id } = await ctx.params;
  const resolved = resolve(resource);
  if (!resolved) return fail("منبع مورد نظر یافت نشد", 404);

  try {
    const existing = await resolved.delegate.findUnique({ where: { id } });
    if (!existing) return fail("مورد یافت نشد", 404);
    await resolved.delegate.delete({ where: { id } });
    await logAudit(admin.id, "delete", resolved.config.model, id, { title: (existing as any).title });
    return ok({ success: true });
  } catch (error: any) {
    if (error?.code === "P2025") return fail("مورد یافت نشد", 404);
    throw error;
  }
}
