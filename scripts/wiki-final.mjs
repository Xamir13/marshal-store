/* eslint-disable */
// Final patient pass for remaining brand logos with generous pacing.
// bun scripts/wiki-final.mjs <start-index> <count>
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

const START = parseInt(process.argv[2] ?? "0", 10);
const COUNT = parseInt(process.argv[3] ?? "7", 10);

// [slug, curated commons titles, en, fa]
const REST = [
  ["xiaomi", [], "Xiaomi", "شیائومی"],
  ["braun", [], "Braun GmbH", "براون"],
  ["delonghi", [], "De'Longhi", "دلونگی"],
  ["tcl", [], "TCL Technology", "تی سی ال"],
  ["gree", ["Gree electric appliances logo.svg"], "Gree Electric", "گری"],
  ["pars-khazar", [], "Pars Khazar", "پارس خزر"],
  ["iran-radiator", [], "Iran Radiator", "ایران رادیاتور"],
  ["avan", [], "Akavan", "اخوان"],
  ["sepehr-electric", [], "Sepehr Electric", "سپهر الکتریک"],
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
  ["korkmaz", [], "Korkmaz", "کرکماز"],
];

const TITLE_BAD = /old|before|year|19\d\d|20\d\d|galaxy|phone|mobile|headquarters|building|store|shop|center|centre|flag|map|sign|stiftung|biologics|foundation|university|washing|fridge|refriger|machine|oven|television|remote|model|series|unpacked|mall|bank|rbc/i;

async function httpGet(url, { binary = false, retries = 1 } = {}) {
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

async function scoreAndPick(candidates, name) {
  const firstWord = name.split(" ")[0].toLowerCase();
  const scored = candidates
    .map((t) => {
      const lower = t.toLowerCase();
      if (!/\.(svg|png)$/i.test(t)) return null;
      if (!lower.includes(firstWord)) return null;
      if (TITLE_BAD.test(lower)) return null;
      return { t, score: (t.endsWith(".svg") ? 40 : 0) + (/(logo|wordmark)/i.test(lower) ? 20 : 0) };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return scored.map((s) => s.t);
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const slice = REST.slice(START, START + COUNT);
  for (const [slug, curated, enName, faName] of slice) {
    const outPath = path.join(OUT_DIR, `${slug}.png`);
    try {
      const st = await fs.stat(outPath);
      if (st.size > 500) {
        console.log(`KEEP ${slug}`);
        continue;
      }
    } catch {
      // fetch
    }
    let ok = false;
    try {
      // 1) curated exact files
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
      // 2) fa → en wikipedia page image
      if (!ok) {
        for (const [lang, title] of [["fa", faName], ["en", enName]]) {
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
      // 3) commons search
      if (!ok) {
        const cands = await scoreAndPick(await searchFiles(`${enName} logo`), enName);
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
      console.log(`ERR  ${slug}: ${e.message.slice(0, 60)}`);
    }
    if (!ok) console.log(`MISS ${slug}`);
    await sleep(4000);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
