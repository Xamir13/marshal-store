// Fetch official brand logos from Wikimedia Commons/Wikipedia for the brands
// that were missing after the earlier passes (samsung, bosch, delonghi, braun,
// tcl, gree). Same pipeline as wiki-final.mjs: curated Commons file → wiki
// page image → Commons search, with bad-title filtering, alpha trim and a
// 640px-normalized PNG output.
// bun scripts/wiki-missing.mjs
import fs from "fs/promises";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "uploads", "brands");
const UA = "MarshallStoreLogoFetcher/1.0 (e-commerce catalog; contact via store)";
const runCurl = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// [slug, curated commons file titles, en wiki title, fa wiki title]
const MISSING = [
  ["samsung", ["Samsung Logo.svg", "Samsung Wordmark.svg", "Samsung logo (blue).svg"], "Samsung", "سامسونگ"],
  ["bosch", ["Bosch logo.svg", "Robert Bosch GmbH logo.svg"], "Robert Bosch GmbH", "بوش"],
  ["delonghi", ["De Longhi logo.svg", "De'Longhi logo.svg"], "De'Longhi", "دلونگی"],
  ["braun", ["Braun logo.svg", "Braun company logo.svg"], "Braun GmbH", "براون"],
  ["tcl", ["TCL logo.svg", "TCL Corporation Logo.svg"], "TCL Technology", "تی سی ال"],
  ["gree", ["Gree electric appliances logo.svg"], "Gree Electric", "گری"],
];

const TITLE_BAD = /old|before|year|19\d\d|20\d\d|galaxy|phone|mobile|headquarters|building|store|shop|center|centre|flag|map|sign|stiftung|biologics|foundation|university|washing|fridge|refriger|machine|oven|television|remote|model|series|unpacked|mall|bank/i;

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
      const head = binary ? stdout.slice(0, 60).toString("utf8") : stdout.toString("utf8");
      if (head.includes("<title>Wikimedia Error</title>") || head.includes("<!DOCTYPE html>")) {
        throw new Error("wikimedia throttled");
      }
      return stdout;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await sleep(6000);
    }
  }
  throw lastErr;
}

async function jget(url) {
  return JSON.parse((await httpGet(url)).toString("utf8"));
}

async function searchFiles(query) {
  const json = await jget(
    "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=15&format=json&srsearch=" +
      encodeURIComponent(query)
  );
  return (json?.query?.search ?? []).map((r) => r.title);
}

async function fileInfo(title, width = 640) {
  const json = await jget(
    "https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=url|mime&iiurlwidth=" +
      width +
      "&format=json&redirects=1&titles=" +
      encodeURIComponent(title)
  );
  const page = Object.values(json?.query?.pages ?? {})[0];
  const info = page?.imageinfo?.[0];
  if (!info || page.missing !== undefined) return null;
  if (info.mime && info.mime !== "image/svg+xml" && info.mime !== "image/png") return null;
  return { title: page.title, thumb: info.thumburl ?? info.url };
}

async function wikiImage(lang, title) {
  const json = await jget(
    `https://${lang}.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=original&format=json&redirects=1&titles=` +
      encodeURIComponent(title)
  );
  const page = Object.values(json?.query?.pages ?? {})[0];
  const src = page?.original?.source;
  if (!src || !/\.(svg|png)$/i.test(src)) return null;
  if (/\.svg$/i.test(src)) {
    const name = src.split("/").pop();
    const info = await fileInfo(`File:${decodeURIComponent(name)}`);
    if (info) return info.thumb;
    return null;
  }
  return src;
}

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
  if (maxX < 0) throw new Error("empty");
  let trimmed = pngBuf;
  if (!(maxX - minX + 1 === width && maxY - minY + 1 === height)) {
    trimmed = await sharp(pngBuf)
      .extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 })
      .png()
      .toBuffer();
  }
  await sharp(trimmed)
    .resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 })
    .toFile(outPath);
}

function scoreAndPick(candidates, name) {
  const firstWord = name.split(" ")[0].toLowerCase();
  return candidates
    .map((t) => {
      const lower = t.toLowerCase();
      if (!/\.(svg|png)$/i.test(t)) return null;
      if (!lower.includes(firstWord)) return null;
      if (TITLE_BAD.test(lower)) return null;
      return { t, score: (t.endsWith(".svg") ? 40 : 0) + (/(logo|wordmark)/i.test(lower) ? 20 : 0) };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.t);
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  for (const [slug, curated, enName, faName] of MISSING) {
    const outPath = path.join(OUT_DIR, `${slug}.png`);
    try {
      const st = await fs.stat(outPath);
      if (st.size > 500) {
        console.log(`KEEP ${slug}`);
        continue;
      }
    } catch {
      // fetch below
    }
    let ok = false;
    try {
      for (const title of curated) {
        try {
          const info = await fileInfo(title);
          if (!info) continue;
          await processLogo(await httpGet(info.thumb, { binary: true }), outPath);
          console.log(`OK   ${slug} <- ${info.title}`);
          ok = true;
          break;
        } catch {
          // next
        }
      }
      if (!ok) {
        for (const [lang, title] of [["en", enName], ["fa", faName]]) {
          try {
            const url = await wikiImage(lang, title);
            if (!url) continue;
            await processLogo(await httpGet(url, { binary: true }), outPath);
            console.log(`OK   ${slug} <- ${lang}wiki:${title}`);
            ok = true;
            break;
          } catch {
            // next
          }
        }
      }
      if (!ok) {
        const cands = scoreAndPick(await searchFiles(`${enName} logo`), enName);
        for (const title of cands.slice(0, 3)) {
          try {
            const info = await fileInfo(title);
            if (!info) continue;
            await processLogo(await httpGet(info.thumb, { binary: true }), outPath);
            console.log(`OK   ${slug} <- search:${info.title}`);
            ok = true;
            break;
          } catch {
            // next
          }
        }
      }
    } catch (e) {
      console.log(`ERR  ${slug}: ${String(e.message).slice(0, 60)}`);
    }
    if (!ok) console.log(`MISS ${slug}`);
    await sleep(4000);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
