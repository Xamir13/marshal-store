/* eslint-disable */
// Fetch official brand logos from Wikimedia Commons (legitimate media
// repository hosting official logo files) with a fallback to the Wikipedia
// page image. All requests go through curl with retry/backoff.
// Usage: bun scripts/wiki-logos.mjs [fetch]
import fs from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "uploads", "brands");
const REPORT_PATH = path.join(ROOT, "tool-results", "brand-logos", "_wiki-report.json");

const UA = "MarshallStoreLogoFetcher/1.0 (e-commerce catalog; contact via store)";
const runCurl = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** slug -> [curated commons filenames, en name, fa wiki title] */
export const BRANDS = [
  ["daewoo", ["Daewoo Electronics logo.svg", "Daewoo logo.svg", "Daewoo Logo.svg", "Daewoo.svg"], "Daewoo Electronics", "دوو الکترونیک"],
  ["xiaomi", ["Xiaomi logo (2021-).svg", "Xiaomi_logo_(2021-).svg", "Xiaomi logo.svg", "Xiaomi Logo.svg"], "Xiaomi", "شیائومی"],
  ["delonghi", ["De'Longhi logo.svg", "DeLonghi logo.svg", "De' Longhi logo.svg", "DeLonghi Logo.svg"], "De'Longhi", "دلونگی"],
  ["braun", ["Braun logo.svg", "Braun Logo.svg", "Braun-Logo.svg"], "Braun GmbH", "براون"],
  ["tcl", ["TCL logo.svg", "TCL Logo.svg", "TCL.svg"], "TCL Technology", "تی سی ال"],
  ["sony", ["Sony logo.svg", "Sony Logo.svg", "Sony.svg"], "Sony", "سونی"],
  ["panasonic", ["Panasonic logo (Black).svg", "Panasonic logo.svg", "Panasonic Wordmark.svg", "Panasonic.svg"], "Panasonic", "پاناسونیک"],
  ["toshiba", ["Toshiba logo.svg", "Toshiba Logo.svg", "Toshiba.svg"], "Toshiba", "توشیبا"],
  ["gree", ["Gree Electric logo.svg", "Gree logo.svg", "Gree Logo.svg", "Gree Electric Appliances logo.svg"], "Gree Electric", "گری"],
  ["midea", ["Midea logo.svg", "Midea Logo.svg", "Midea.svg", "Midea Group logo.svg"], "Midea", "میدیا"],
  ["dyson", ["Dyson logo.svg", "Dyson Logo.svg", "Dyson.svg"], "Dyson", "دایسون"],
  ["snowa", [], "Snowa", "اسنوا"],
  ["himalia", [], "Himalia", "هیمالیا"],
  ["pars-khazar", ["Pars Khazar logo.svg", "ParsKhazar logo.svg"], "Pars Khazar", "پارس خزر"],
  ["avan", [], "Akavan", "اخوان"],
  ["sepehr-electric", [], "Sepehr Electric", "سپهر الکتریک"],
  ["iran-radiator", ["Iran Radiator logo.svg"], "Iran Radiator", "ایران رادیاتور"],
  ["botan", [], "Botan", "بوتان"],
  ["lorca", [], "Lorca", "لورچ"],
  ["emersun", [], "Emersun", "امرسان"],
  ["gamma", [], "Gamma", "گاما"],
  ["royal", [], "Royal", "رویال"],
  ["gplus", [], "GPlus", "جی پلاس"],
  ["aqua", [], "Aqua", "آکوا"],
  ["entekhab", [], "Entekhab Group", "گروه صنعتی انتخاب"],
  ["green", [], "Green", "گرین"],
  ["arix", [], "Arix", "آرکس"],
  ["general", [], "General", "جنرال"],
  ["korkmaz", ["Korkmaz logo.svg", "KorkmazLogo.svg"], "Korkmaz", "کرکماز"],
  ["samsung", ["Samsung Wordmark BLUE.svg", "Samsung Blue Wordmark.svg", "Samsung Logo BLUE RGB.svg", "Samsung Orig Wordmark BLUE RGB.png", "Samsung Orig Wordmark BLACK RGB.png"], "Samsung", "سامسونگ"],
  ["lg", ["LG Electronics Logo (modern).svg"], "LG", "ال جی"],
  ["bosch", ["Bosch-logo.svg", "Bosch logo.svg", "Bosch-Logo.svg", "Bosch (logo).svg", "Bosch current logo.svg"], "Bosch", "بوش"],
  ["kenwood", ["Kenwood logo.svg", "Kenwood Limited logo.svg", "Kenwood.svg", "Kenwood Logo.svg"], "Kenwood Limited", "کنوود"],
  ["philips", ["Philips Logo.svg", "Philips logo.svg", "Philips wordmark.svg", "Philips new logo.svg"], "Philips", "فیلیپس"],
  ["tefal", ["Tefal logo.svg", "Tefal.svg", "Tefal Logo.svg"], "Tefal", "تفال"],
  ["beko", ["Beko logo.svg", "Beko Logo.svg", "Beko.svg"], "Beko", "بکو"],
  ["whirlpool", ["Whirlpool Corporation logo.svg", "Whirlpool logo.svg", "Whirlpool Logo.svg"], "Whirlpool Corporation", "ویرپول"],
  ["moulinex", ["Moulinex logo.svg", "Moulinex.svg", "Moulinex Logo.svg"], "Moulinex", "مولینکس"],
  ["electrolux", ["Electrolux logo.svg", "Electrolux Logo.svg", "Electrolux.svg"], "Electrolux", "الکترولوکس"],
  ["hisense", ["Hisense logo.svg", "Hisense Logo.svg", "Hisense.svg", "Hisense Logo 2019.svg"], "Hisense", "هایسنس"],
];


async function httpGet(url, { binary = false, retries = 2 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const args = ["-s", "--max-time", "30", "-A", UA, "-L", ...(binary ? ["--output", "-"] : []), url];
      const { stdout } = await runCurl("curl", args, {
        timeout: 40000,
        maxBuffer: 20 * 1024 * 1024,
        encoding: binary ? "buffer" : "utf8",
      });
      const text = binary ? stdout.slice(0, 60).toString("utf8") : stdout.toString("utf8");
      if (!binary && text.includes("<title>Wikimedia Error</title>")) {
        throw new Error("wikimedia error page (rate limited)");
      }
      if (binary && (text.includes("<!DOCTYPE html>") || text.includes("<html"))) {
        throw new Error("html instead of image");
      }
      return stdout;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(8000 * (attempt + 1));
    }
  }
  throw lastErr;
}

async function jget(url) {
  const stdout = await httpGet(url);
  return JSON.parse(stdout.toString("utf8"));
}

/** Check many exact file titles in ONE api call; return those that exist with thumb URLs. */
async function checkFiles(titles, width = 640) {
  if (titles.length === 0) return [];
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|mime&iiurlwidth=" +
    width +
    "&format=json&redirects=1&titles=" +
    encodeURIComponent(titles.join("|"));
  const json = await jget(url);
  const pages = Object.values(json?.query?.pages ?? {});
  const out = [];
  for (const page of pages) {
    const info = page?.imageinfo?.[0];
    if (!info || page.missing !== undefined) continue;
    if (info.mime && info.mime !== "image/svg+xml" && info.mime !== "image/png") continue;
    out.push({ title: page.title, thumb: info.thumburl ?? info.url, mime: info.mime });
  }
  return out;
}

/** Wikipedia page image fallback. */
async function wikiPageImage(lang, title) {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=original&format=json&redirects=1&titles=` +
    encodeURIComponent(title);
  const json = await jget(url);
  const pages = Object.values(json?.query?.pages ?? {});
  const source = pages[0]?.original?.source;
  if (!source || !/\.(svg|png)$/i.test(source)) return null;
  return source;
}

async function searchCommonFiles(query) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=20&format=json&srsearch=" +
    encodeURIComponent(query);
  const json = await jget(url);
  return (json?.query?.search ?? []).map((r) => r.title);
}

const TITLE_BAD = /old|before|year|19\d\d|20\d\d|galaxy|phone|mobile|headquarters|building|store|shop|center|centre|flag|map|sign|stiftung|biologics|foundation|university|washing|fridge|refriger|machine|oven|television|remote|model|series|unpacked|internet|mall|a8|a10|a15|a5[0-9]/i;

async function processLogo(pngBuf, outPath) {
  const { data, info } = await sharp(pngBuf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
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
  if (maxX < 0) throw new Error("empty logo");
  let trimmed = pngBuf;
  if (!(maxX - minX + 1 === width && maxY - minY + 1 === height)) {
    trimmed = await sharp(pngBuf)
      .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
      .png()
      .toBuffer();
  }
  const meta = await sharp(trimmed).metadata();
  await sharp(trimmed)
    .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
  return { w: meta.width, h: meta.height };
}

async function fetchBrand(entry) {
  const [slug, curated, enName, faName] = entry;
  const outPath = path.join(OUT_DIR, `${slug}.png`);
  try {
    const st = await fs.stat(outPath);
    if (st.size > 500) return { slug, ok: true, kept: true };
  } catch {
    // fetch below
  }

  // 1) Curated exact filenames (single batched api call)
  try {
    const found = await checkFiles(curated);
    for (const f of found) {
      if (TITLE_BAD.test(f.title)) continue;
      try {
        const buf = await httpGet(f.thumb, { binary: true });
        const dims = await processLogo(buf, outPath);
        return { slug, ok: true, file: f.title, size: `${dims.w}x${dims.h}` };
      } catch {
        // next candidate
      }
    }
  } catch {
    // fall through
  }
  await sleep(600);

  // 2) Wikipedia page image (fa → en)
  for (const [lang, title] of [["fa", faName], ["en", enName]]) {
    try {
      const src = await wikiPageImage(lang, title);
      if (!src) continue;
      // use commons thumb renderer for svg originals to get PNG
      let fetchUrl = src;
      if (/\.svg$/i.test(src)) {
        const m = src.match(/\/([^/]+)$/);
        if (m) {
          fetchUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent("File:" + decodeURIComponent(m[1]))}&prop=imageinfo&iiprop=url&iiurlwidth=640&format=json`;
          const json = await jget(fetchUrl);
          const page = Object.values(json?.query?.pages ?? {})[0];
          const info = page?.imageinfo?.[0];
          if (info?.thumburl) fetchUrl = info.thumburl;
        }
      }
      const buf = await httpGet(fetchUrl, { binary: true });
      const dims = await processLogo(buf, outPath);
      return { slug, ok: true, wiki: `${lang}:${title}`, size: `${dims.w}x${dims.h}` };
    } catch {
      // next
    }
  }
  await sleep(600);

  // 3) Commons text search fallback
  try {
    const titles = await searchCommonFiles(`${enName} logo`);
    const exact = titles
      .filter((t) => {
        const lower = t.toLowerCase();
        return lower.includes(enName.split(" ")[0].toLowerCase()) && !TITLE_BAD.test(lower) && /\.(svg|png)$/i.test(t);
      })
      .slice(0, 3);
    const found = await checkFiles(exact);
    for (const f of found) {
      try {
        const buf = await httpGet(f.thumb, { binary: true });
        const dims = await processLogo(buf, outPath);
        return { slug, ok: true, file: f.title, size: `${dims.w}x${dims.h}` };
      } catch {
        // next
      }
    }
  } catch {
    // exhausted
  }

  return { slug, ok: false };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const results = [];
  for (const entry of BRANDS) {
    const r = await fetchBrand(entry);
    results.push(r);
    console.log(
      `${r.ok ? "OK  " : "MISS"} ${r.slug}${r.file ? ` <- ${r.file}` : r.wiki ? ` <- wiki:${r.wiki}` : ""}${r.kept ? " (kept)" : ""}`
    );
    await sleep(1200);
  }
  await fs.writeFile(REPORT_PATH, JSON.stringify(results, null, 1));
  console.log(
    `done: ${results.filter((r) => r.ok && !r.kept).length} fetched, ${results.filter((r) => r.kept).length} kept, ${results.filter((r) => !r.ok).length} missing`
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
