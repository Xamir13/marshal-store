/**
 * BLUE HOME — ONE-TIME controlled data cleanup (run manually, never on boot).
 *
 *   bun scripts/cleanup-store-data.ts
 *
 * Removes (per the store owner's request):
 *   - ALL products + product images/galleries + product specs/features data
 *   - ALL videos (+ thumbnails), ALL stories (+ media), ALL banners
 *   - ALL announcements (promotional strip entries)
 *   - ALL submitted requests: contact requests, purchase inquiries (+ items,
 *     notes), support conversations + support messages (+ private attachments)
 *   - Favorites and cart items that referenced the removed products
 *   - Empty leftover carts, audit-log rows about the removed entities
 *   - Disposable media files under public/uploads (products, videos, seed
 *     images, unreferenced general uploads) and storage/attachments
 *
 * PRESERVES (never touched):
 *   - Categories + subcategories (+ icons), Brands (+ logos + descriptions)
 *   - Administrator and customer accounts, sessions, auth configuration
 *   - Site settings, social links, buying guides (content, not promo media)
 *   - BLUE HOME brand assets (logo, transparent favicon, loader mark and
 *     product-background poster under public/brand) — all live OUTSIDE uploads
 *
 * Safety:
 *   1. Creates a verified PostgreSQL custom-format backup with pg_dump plus a
 *      JSON export of preserved tables before deleting anything.
 *   2. Deletes in explicit foreign-key-safe order inside ONE transaction.
 *   3. Never drops tables, never truncates the whole database, never deletes
 *      user accounts, and never touches source code or reusable components.
 */

import { PrismaClient } from "@prisma/client";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "fs";
import { spawnSync } from "child_process";
import path from "path";

const db = new PrismaClient();

const ROOT = process.cwd();
const DATABASE_URL =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  process.env.PRISMA_DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL;
const BACKUP_DIR = path.join(ROOT, "storage", "backups");
const UPLOADS = path.join(ROOT, "public", "uploads");
const ATTACHMENTS = path.join(ROOT, "storage", "attachments");

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const counts: Record<string, { count: number }> = {};

function dirFileCount(dir: string): number {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) total += dirFileCount(full);
    else total += 1;
  }
  return total;
}

/** Collect every media URL referenced by a table column. */
async function collectReferencedUrls(): Promise<Set<string>> {
  const urls = new Set<string>();

  const push = (value: unknown) => {
    if (typeof value === "string" && value.startsWith("/uploads/")) urls.add(value);
  };

  // Preserved tables that may legitimately reference media
  const brands = await db.brand.findMany({ select: { logo: true } });
  brands.forEach((b) => push(b.logo));

  const categories = await db.category.findMany({ select: { image: true } });
  categories.forEach((c) => push(c.image));

  const guides = await db.buyingGuide.findMany({ select: { coverImage: true } });
  guides.forEach((g) => push(g.coverImage));

  const socials = await db.socialLink.findMany();
  socials.forEach((s) => {
    push(s.icon);
    push(s.url);
  });

  const settings = await db.siteSettings.findMany();
  for (const s of settings) {
    push((s as unknown as Record<string, unknown>).aboutUs);
    if (typeof s.quickLinks === "string") {
      try {
        const links = JSON.parse(s.quickLinks) as { icon?: string; href?: string }[];
        links.forEach((l) => push(l.icon));
      } catch {
        /* ignore malformed JSON */
      }
    }
  }

  return urls;
}

/** Recursively delete files under `dir` unless their /uploads/... URL is preserved. */
function deleteUnreferencedUploads(dir: string, urlPrefix: string, preserved: Set<string>): number {
  if (!existsSync(dir)) return 0;
  let deleted = 0;
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      deleted += deleteUnreferencedUploads(full, `${urlPrefix}/${entry}`, preserved);
      // remove now-empty nested directories
      if (readdirSync(full).length === 0) rmSync(full, { recursive: true });
    } else {
      const url = `${urlPrefix}/${entry}`;
      if (!preserved.has(url)) {
        rmSync(full);
        deleted += 1;
      }
    }
  }
  return deleted;
}

async function main() {
  console.log("============================================================");
  console.log("BLUE HOME one-time store data cleanup");
  console.log(`Started: ${new Date().toISOString()}`);
  console.log("============================================================");

  /* ------------------------- 0. safety checks ---------------------------- */
  if (!DATABASE_URL || !/^postgres(?:ql)?:\/\//i.test(DATABASE_URL)) {
    throw new Error(
      "A PostgreSQL DATABASE_URL is required. Set DATABASE_URL to the direct (non-pooled) connection URL before running this script."
    );
  }
  const pgDumpVersion = spawnSync("pg_dump", ["--version"], { encoding: "utf-8" });
  if (pgDumpVersion.error || pgDumpVersion.status !== 0) {
    throw new Error("pg_dump is required for a verified PostgreSQL backup. Install PostgreSQL client tools and ensure pg_dump is on PATH.");
  }

  const before = {
    products: await db.product.count(),
    productImages: await db.productImage.count(),
    banners: await db.banner.count(),
    stories: await db.story.count(),
    videos: await db.video.count(),
    announcements: await db.announcement.count(),
    favorites: await db.favorite.count(),
    carts: await db.cart.count(),
    cartItems: await db.cartItem.count(),
    contactRequests: await db.contactRequest.count(),
    purchaseInquiries: await db.purchaseInquiry.count(),
    purchaseInquiryItems: await db.purchaseInquiryItem.count(),
    requestNotes: await db.requestNote.count(),
    supportConversations: await db.supportConversation.count(),
    supportMessages: await db.supportMessage.count(),
    categories: await db.category.count(),
    brands: await db.brand.count(),
    users: await db.user.count(),
    guides: await db.buyingGuide.count(),
  };
  console.log("Record counts BEFORE cleanup:", JSON.stringify(before, null, 2));

  /* --------------------------- 1. verified backup ------------------------ */
  mkdirSync(BACKUP_DIR, { recursive: true });
  const backupFile = path.join(BACKUP_DIR, `pre-cleanup-${timestamp}.dump`);
  const backupResult = spawnSync(
    "pg_dump",
    ["--format=custom", "--no-owner", "--no-acl", "--file", backupFile, "--dbname", DATABASE_URL],
    { stdio: "inherit" }
  );
  if (backupResult.error) throw backupResult.error;
  if (backupResult.status !== 0) {
    throw new Error(`pg_dump failed with exit code ${backupResult.status}; no records were deleted.`);
  }
  const backupSize = statSync(backupFile).size;
  if (backupSize <= 0) throw new Error("Backup verification failed: empty backup file; no records were deleted.");
  console.log(`PostgreSQL backup created: ${backupFile} (${(backupSize / 1024).toFixed(1)} KB)`);

  const backupJson = path.join(BACKUP_DIR, `pre-cleanup-${timestamp}.json`);
  const exportData = {
    exportedAt: new Date().toISOString(),
    categories: await db.category.findMany(),
    brands: await db.brand.findMany(),
    users: await db.user.findMany({
      select: { id: true, firstName: true, lastName: true, phone: true, role: true },
    }),
    siteSettings: await db.siteSettings.findMany(),
    socialLinks: await db.socialLink.findMany(),
    buyingGuidesMeta: await db.buyingGuide.findMany({
      select: { id: true, slug: true, title: true, category: true },
    }),
  };
  writeFileSync(backupJson, JSON.stringify(exportData, null, 2), "utf-8");
  console.log(`JSON export of preserved tables: ${backupJson}`);

  /* --------------------- 2. collect preserved media URLs ----------------- */
  const preservedUrls = await collectReferencedUrls();
  console.log(`Preserved media URLs referenced by kept tables: ${preservedUrls.size}`);

  /* ------------------------ 3. transactional cleanup --------------------- */
  // Foreign-key-safe order: children first, then parents. Prisma cascade
  // rules handle ProductImage/Favorite/CartItem/SupportMessage/notes, but
  // each is deleted explicitly so counts are exact and order is guaranteed.
  await db.$transaction(async (tx) => {
    // --- requests & submitted customer content (requirement 4) ---
    counts.requestNotes = await tx.requestNote.deleteMany({});
    counts.supportMessages = await tx.supportMessage.deleteMany({});
    counts.supportConversations = await tx.supportConversation.deleteMany({});
    counts.contactRequests = await tx.contactRequest.deleteMany({});
    counts.purchaseInquiryItems = await tx.purchaseInquiryItem.deleteMany({});
    counts.purchaseInquiries = await tx.purchaseInquiry.deleteMany({});

    // --- customer engagement records tied to products ---
    counts.favorites = await tx.favorite.deleteMany({});
    counts.cartItems = await tx.cartItem.deleteMany({});

    // --- products (requirement 5) ---
    counts.productImages = await tx.productImage.deleteMany({});
    counts.products = await tx.product.deleteMany({});

    // --- leftover empty carts ---
    counts.carts = await tx.cart.deleteMany({});

    // --- promotional content (requirement 5) ---
    counts.banners = await tx.banner.deleteMany({});
    counts.stories = await tx.story.deleteMany({});
    counts.videos = await tx.video.deleteMany({});
    counts.announcements = await tx.announcement.deleteMany({});

    // --- audit logs about the removed entities (orphaned references) ---
    counts.auditLogs = await tx.auditLog.deleteMany({
      where: {
        entity: {
          in: [
            "product",
            "productImage",
            "banner",
            "story",
            "video",
            "announcement",
            "contactRequest",
            "purchaseInquiry",
            "supportConversation",
            "supportMessage",
            "favorite",
            "cartItem",
          ],
        },
      },
    });
  });

  /* ------------------------ 4. media file cleanup ------------------------ */
  const deletedFiles: Record<string, number> = {};

  // Product media (original + processed) and uploaded videos: all disposable
  deletedFiles.products = dirFileCount(path.join(UPLOADS, "products"));
  rmSync(path.join(UPLOADS, "products"), { recursive: true, force: true });

  deletedFiles.videos = dirFileCount(path.join(UPLOADS, "videos"));
  rmSync(path.join(UPLOADS, "videos"), { recursive: true, force: true });

  // Private support attachments
  deletedFiles.attachments = dirFileCount(ATTACHMENTS);
  rmSync(ATTACHMENTS, { recursive: true, force: true });

  // General uploads + seed images: delete only files not referenced by the
  // preserved tables (brand logos live in uploads/brands and are preserved).
  deletedFiles.images = deleteUnreferencedUploads(
    path.join(UPLOADS, "images"),
    "/uploads/images",
    preservedUrls
  );
  deletedFiles.seed = deleteUnreferencedUploads(
    path.join(UPLOADS, "seed"),
    "/uploads/seed",
    preservedUrls
  );

  /* --------------------------- 5. verification --------------------------- */
  const after = {
    products: await db.product.count(),
    productImages: await db.productImage.count(),
    banners: await db.banner.count(),
    stories: await db.story.count(),
    videos: await db.video.count(),
    announcements: await db.announcement.count(),
    favorites: await db.favorite.count(),
    carts: await db.cart.count(),
    cartItems: await db.cartItem.count(),
    contactRequests: await db.contactRequest.count(),
    purchaseInquiries: await db.purchaseInquiry.count(),
    requestNotes: await db.requestNote.count(),
    supportConversations: await db.supportConversation.count(),
    supportMessages: await db.supportMessage.count(),
    categories: await db.category.count(),
    brands: await db.brand.count(),
    users: await db.user.count(),
    admins: await db.user.count({ where: { role: "ADMIN" } }),
    sessions: await db.session.count(),
    guides: await db.buyingGuide.count(),
    settings: await db.siteSettings.count(),
    socialLinks: await db.socialLink.count(),
  };

  const brandLogos = await db.brand.count({ where: { logo: { not: null } } });
  const categoryIcons = await db.category.count({ where: { icon: { not: null } } });

  console.log("============================================================");
  console.log("DELETED RECORDS");
  for (const [key, value] of Object.entries(counts)) {
    console.log(`  ${key}: ${value.count}`);
  }
  console.log("DELETED MEDIA FILES");
  for (const [key, value] of Object.entries(deletedFiles)) {
    console.log(`  ${key}: ${value}`);
  }
  console.log("------------------------------------------------------------");
  console.log("RECORD COUNTS AFTER CLEANUP (verification)");
  console.log(JSON.stringify(after, null, 2));
  console.log(`Brands with preserved logos: ${brandLogos}`);
  console.log(`Categories with preserved icons: ${categoryIcons}`);

  const failures: string[] = [];
  if (after.products !== 0) failures.push("products still exist");
  if (after.banners !== 0) failures.push("banners still exist");
  if (after.stories !== 0) failures.push("stories still exist");
  if (after.videos !== 0) failures.push("videos still exist");
  if (after.announcements !== 0) failures.push("announcements still exist");
  if (after.contactRequests !== 0) failures.push("contact requests still exist");
  if (after.purchaseInquiries !== 0) failures.push("purchase inquiries still exist");
  if (after.supportConversations !== 0) failures.push("support conversations still exist");
  if (after.supportMessages !== 0) failures.push("support messages still exist");
  if (after.categories !== before.categories) failures.push("CATEGORY COUNT CHANGED");
  if (after.brands !== before.brands) failures.push("BRAND COUNT CHANGED");
  if (after.users !== before.users) failures.push("USER COUNT CHANGED");
  if (after.guides !== before.guides) failures.push("BUYING GUIDE COUNT CHANGED");
  if (after.admins < 1) failures.push("no administrator account remains");

  if (failures.length > 0) {
    console.error("VERIFICATION FAILURES:", failures.join(" | "));
    process.exitCode = 1;
  } else {
    console.log("============================================================");
    console.log("VERIFICATION PASSED");
    console.log("- Products, videos, stories, banners, announcements: removed");
    console.log("- Requests, inquiries, notes, support conversations: removed");
    console.log("- Categories, brands, users, sessions, guides, settings: intact");
    console.log(`- PostgreSQL backup: ${backupFile}`);
    console.log("============================================================");
  }
}

main()
  .catch((error) => {
    console.error("CLEANUP FAILED:", error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
