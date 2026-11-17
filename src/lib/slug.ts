import "server-only";
import { db } from "@/lib/db";

export function slugify(input: string): string {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (slug) return slug;
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

type SlugModel = "product" | "category" | "brand" | "buyingGuide";

/** Generate a guaranteed-unique slug for the given model. */
export async function ensureUniqueSlug(
  model: string,
  title: string,
  requested?: string | null,
  excludeId?: string
): Promise<string> {
  const base = slugify(requested && requested.trim() ? requested : title);
  let candidate = base;
  let suffix = 1;
  for (;;) {
    const delegate = db[model as SlugModel] as unknown as {
      findFirst: (args: {
        where: Record<string, unknown>;
      }) => Promise<{ id: string } | null>;
    };
    const existing = await delegate.findFirst({
      where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) },
    });
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}
