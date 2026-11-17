/**
 * Wire brand logo assets into the database.
 *
 * For every file in public/uploads/brands/<slug>.png that matches an existing
 * brand slug, sets the brand.logo path (persistent local storage — no
 * third-party hotlinking). Brands without a verified file keep their clean
 * typographic fallback in the UI. Idempotent and safe to re-run.
 *
 * Run: bun scripts/apply-brand-logos.ts
 */
import { existsSync } from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const LOGO_DIR = path.join(process.cwd(), "public", "uploads", "brands");

async function main() {
  const brands = await db.brand.findMany({ select: { id: true, slug: true, title: true, logo: true } });
  let linked = 0;
  for (const brand of brands) {
    const file = path.join(LOGO_DIR, `${brand.slug}.png`);
    if (!existsSync(file)) continue;
    const logoPath = `/uploads/brands/${brand.slug}.png`;
    if (brand.logo !== logoPath) {
      await db.brand.update({ where: { id: brand.id }, data: { logo: logoPath } });
      console.log(`LINKED ${brand.slug} -> ${logoPath}`);
    } else {
      console.log(`OK     ${brand.slug} (already linked)`);
    }
    linked += 1;
  }
  const total = await db.brand.count();
  console.log(`\nBrands with logo assets: ${linked}/${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
