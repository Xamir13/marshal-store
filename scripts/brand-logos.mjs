/* eslint-disable */
// Fetch official brand logos via z-ai image-search, pick the best candidate,
// normalize with sharp and store under public/uploads/brands/<slug>.png
// Usage: bun scripts/brand-logos.mjs fetch|process|db|sheet
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const run = promisify(execFile);
const ROOT = process.cwd();
const RESULTS_DIR = path.join(ROOT, "tool-results", "brand-logos");
const OUT_DIR = path.join(ROOT, "public", "uploads", "brands");

/** slug -> search query (Persian for Iranian brands, specific English for global) */
export const BRANDS = [
  ["samsung", "Samsung official brand logo png"],
  ["lg", "LG company official logo png"],
  ["bosch", "Bosch company logo png transparent background"],
  ["daewoo", "Daewoo Electronics company logo png"],
  ["xiaomi", "Xiaomi official brand logo png"],
  ["kenwood", "Kenwood home appliances company logo png"],
  ["snowa", "لوگو برند اسنوا png"],
  ["himalia", "لوگو برند هیمالیا لوازم خانگی png"],
  ["pars-khazar", "لوگو شرکت پارس خزر png"],
  ["avan", "لوگو شرکت اخوان png"],
  ["sepehr-electric", "لوگو شرکت سپهر الکتریک png"],
  ["iran-radiator", "لوگو شرکت ایران رادیاتور png"],
  ["botan", "لوگو شرکت بوتان png"],
  ["lorca", "لوگو برند لورچ png"],
  ["emersun", "لوگو برند امرسان png"],
  ["gamma", "لوگو برند گاما لوازم خانگی png"],
  ["royal", "لوگو برند رویال لوازم خانگی ایرانی png"],
  ["gplus", "لوگو برند جی پلاس png"],
  ["aqua", "لوگو برند آکوا آبگرمکن png"],
  ["entekhab", "لوگو گروه صنعتی انتخاب png"],
  ["green", "لوگو برند گرین کولر گازی png"],
  ["arix", "لوگو برند آرکس png"],
  ["philips", "Philips wordmark logo png transparent"],
  ["tefal", "Tefal brand logo png transparent"],
  ["beko", "Beko brand logo png transparent"],
  ["whirlpool", "Whirlpool brand logo png transparent"],
  ["delonghi", "DeLonghi brand logo png transparent"],
  ["braun", "Braun GmbH brand logo png"],
  ["moulinex", "Moulinex brand logo png transparent"],
  ["electrolux", "Electrolux brand logo png transparent"],
  ["hisense", "Hisense company logo png transparent"],
  ["tcl", "TCL electronics company logo png"],
  ["sony", "Sony company logo png transparent"],
  ["panasonic", "Panasonic company logo png transparent"],
  ["toshiba", "Toshiba company logo png transparent"],
  ["gree", "Gree Electric air conditioner logo png"],
  ["midea", "Midea company logo png transparent"],
  ["general", "لوگو برند جنرال لوازم خانگی png"],
  ["korkmaz", "Korkmaz Turkish cookware brand logo png"],
  ["dyson", "Dyson company logo png transparent"],
];

const BAD_SOURCES = /dreamstime|shutterstock|alamy|istock|getty|freepik|123rf|vectorstock|adobe/i;
const PRIORITY_SOURCES = /logo\.wine|wikimedia|wikipedia|seeklogo|brandsoftheworld|official|logos-world|pngwing|cleanpng|stickpng|pngmart|freeiconspng|1000logos/i;

async function ensureDirs() {
  await fs.mkdir(RESULTS_DIR, { recursive: true });
  await fs.mkdir(OUT_DIR, { recursive: true });
}

async function searchBrand(slug, query) {
  const outPath = path.join(RESULTS_DIR, `${slug}.json`);
  try {
    const meta = await fs.stat(outPath).catch(() => null);
    if (meta && meta.size > 50) {
      return JSON.parse(await fs.readFile(outPath, "utf8"));
    }
  } catch {
    // refetch below
  }
  try {
    const { stdout } = await run(
      "z-ai",
      ["image-search", "-q", `${query} transparent`, "--count", "8", "--gl", "us", "--no-rank"],
      { timeout: 110000, maxBuffer: 10 * 1024 * 1024 }
    );
    const start = stdout.indexOf("{");
    const json = JSON.parse(stdout.slice(start));
    await fs.writeFile(outPath, JSON.stringify(json, null, 1));
    return json;
  } catch (error) {
    console.error(`[search] ${slug} failed: ${error.message}`);
    return { success: false, results: [] };
  }
}

async function fetchAll(list) {
  const BATCH = 3; // small batches: the search API rate-limits aggressively
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let done = 0;
  for (let i = 0; i < list.length; i += BATCH) {
    const batch = list.slice(i, i + BATCH);
    const results = await Promise.allSettled(batch.map(([slug, query]) => searchBrand(slug, query)));
    done += results.length;
    console.log(`batch ${Math.floor(i / BATCH) + 1}: ${done}/${list.length} fetched`);
    if (i + BATCH < list.length) await sleep(12000);
  }
}

/* ------------------------------- processing ------------------------------- */

async function download(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(25000),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; BlueHomeBot/1.0)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const type = (res.headers.get("content-type") ?? "").toLowerCase();
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 800) throw new Error("too small");
  return { buf, type };
}

async function evaluateCandidate(result) {
  const { original_url: url, source = "" } = result;
  if (!url) return null;
  if (BAD_SOURCES.test(source)) return null;
  try {
    const { buf } = await download(url);
    const isSvg =
      url.toLowerCase().endsWith(".svg") ||
      buf.slice(0, 300).toString("utf8").includes("<svg");
    let img = sharp(buf, { density: 300 });
    let meta;
    if (isSvg) {
      img = sharp(buf, { density: 300 });
      meta = await img.metadata();
      // rasterize svg at high resolution
      const targetW = Math.max(360, Math.min(900, 900));
      const raster = await sharp(buf, { density: 300 })
        .resize({ width: targetW })
        .png()
        .toBuffer();
      img = sharp(raster);
      meta = await img.metadata();
    } else {
      meta = await img.metadata();
    }
    if (!meta.width || !meta.height) return null;
    const ratio = meta.width / meta.height;
    if (ratio < 0.18 || ratio > 5.5) return null;
    if (meta.width < 96 || meta.height < 24) return null;

    // ensure RGBA PNG with transparency preserved
    const hasAlpha = meta.hasAlpha && meta.channels === 4;
    const png = await img.ensureAlpha().png().toBuffer();
    const finalMeta = await sharp(png).metadata();

    const score =
      Math.min(finalMeta.width ?? 0, 1200) +
      (isSvg ? 800 : 0) +
      (hasAlpha ? 400 : 0) +
      (PRIORITY_SOURCES.test(source) ? 600 : 0) -
      (/\.jpg|\.jpeg/.test(url) && !hasAlpha ? 250 : 0);

    return { url, source, png, hasAlpha: finalMeta.hasAlpha, width: finalMeta.width, height: finalMeta.height, score };
  } catch {
    return null;
  }
}

/** Tight-crop transparency then pad to consistent card canvas. */
async function finalize(png, outPath) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  // find opaque bbox (threshold > 8)
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  let trimmed;
  if (maxX < 0 || (maxX - minX + 1 === width && maxY - minY + 1 === height)) {
    trimmed = png;
  } else {
    trimmed = await sharp(png)
      .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
      .png()
      .toBuffer();
  }
  const resized = await sharp(trimmed)
    .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
  return resized;
}

async function processAll() {
  const report = [];
  for (const [slug] of BRANDS) {
    const outPath = path.join(OUT_DIR, `${slug}.png`);
    try {
      const json = JSON.parse(await fs.readFile(path.join(RESULTS_DIR, `${slug}.json`), "utf8"));
      if (!json.success || !Array.isArray(json.results)) {
        report.push({ slug, ok: false, reason: "no search results" });
        continue;
      }
      const evaluated = (await Promise.all(json.results.map(evaluateCandidate))).filter(Boolean);
      if (evaluated.length === 0) {
        report.push({ slug, ok: false, reason: "no valid candidate" });
        continue;
      }
      evaluated.sort((a, b) => b.score - a.score);
      const best = evaluated[0];
      await finalize(best.png, outPath);
      report.push({ slug, ok: true, source: best.source, url: best.url, size: `${best.width}x${best.height}`, alpha: best.hasAlpha });
    } catch (error) {
      report.push({ slug, ok: false, reason: error.message });
    }
  }
  await fs.writeFile(path.join(RESULTS_DIR, "_report.json"), JSON.stringify(report, null, 1));
  const okCount = report.filter((r) => r.ok).length;
  console.log(`processed ${okCount}/${BRANDS.length} logos`);
  for (const r of report.filter((x) => !x.ok)) console.log(`  FAIL ${r.slug}: ${r.reason}`);
}

/* ---------------------------------- db ------------------------------------ */

async function updateDb() {
  const { PrismaClient } = await import("@prisma/client");
  const db = new PrismaClient();
  try {
    let updated = 0;
    for (const [slug] of BRANDS) {
      const rel = `/uploads/brands/${slug}.png`;
      try {
        await fs.access(path.join(OUT_DIR, `${slug}.png`));
        await db.brand.updateMany({ where: { slug }, data: { logo: rel } });
        updated++;
      } catch {
        // keep null logo → typographic fallback
      }
    }
    console.log(`db updated: ${updated}/${BRANDS.length}`);
  } finally {
    await db.$disconnect();
  }
}

/* ------------------------------- contact sheet ----------------------------- */

async function contactSheet() {
  const tiles = [];
  const cols = 8;
  const cell = 160;
  let col = 0, row = 0;
  const compositeOps = [];
  for (const [slug] of BRANDS) {
    const p = path.join(OUT_DIR, `${slug}.png`);
    try {
      await fs.access(p);
      const tile = await sharp(p).resize({ width: 128, height: 96, fit: "inside" }).png().toBuffer();
      compositeOps.push({ input: tile, left: col * cell + 16, top: row * cell + 16 });
      col++;
      if (col >= cols) { col = 0; row++; }
    } catch {
      // skip missing
    }
  }
  const rows = Math.ceil(BRANDS.length / cols);
  await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: "#ffffff" } })
    .composite(compositeOps)
    .png()
    .toFile(path.join(RESULTS_DIR, "_contact-sheet.png"));
  console.log("contact sheet written");
}

/* ---------------------------------- main ----------------------------------- */

async function main() {
  await ensureDirs();
  const mode = process.argv[2] ?? "all";
  if (mode === "fetch" || mode === "all") await fetchAll(BRANDS);
  if (mode === "process" || mode === "all") await processAll();
  if (mode === "db" || mode === "all") await updateDb();
  if (mode === "sheet") await contactSheet();
}

// Only auto-run when executed directly (not when imported by helper scripts)
const invoked = process.argv[1] && process.argv[1].endsWith("brand-logos.mjs");
if (invoked) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
