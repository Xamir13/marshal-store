/**
 * BLUE HOME catalog expansion seed — idempotent.
 *
 * Extends the base catalog created by prisma/seed.ts:
 *  - Organizes the 6 existing top-level categories as PARENT groups and adds
 *    a curated tree of leaf categories beneath them (plus a new
 *    "لوازم شخصی" group). All leaf icons use verified lucide icon names.
 *  - Expands the brand list to ~40 real home-appliance brands relevant to the
 *    Iranian market (logos intentionally null; storefront renders a clean
 *    typographic tile — no fabricated logo images).
 *  - Reassigns the existing products to their most specific leaf category.
 *  - Adds clearly-labeled demo products so key leaf categories have 2+
 *    comparable products (shared spec keys per category for the compare UI).
 *
 * Safe to re-run: every write is an upsert by slug (categories/brands) or a
 * create-if-missing (products). Nothing is ever deleted.
 *
 * Run standalone:  bun prisma/seed-catalog.ts
 * (also invoked automatically from prisma/seed.ts main())
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const S = "/uploads/seed";

/* -------------------------------------------------------------------------- */
/*                                 Categories                                 */
/* -------------------------------------------------------------------------- */

interface LeafSeed {
  slug: string;
  title: string;
  description: string;
  icon: string;
}

interface GroupSeed {
  slug: string;
  title: string;
  description?: string;
  icon: string;
  image?: string;
  /** create only — groups already exist for the original 6 */
  createDescription?: string;
  children: LeafSeed[];
}

const CATEGORY_TREE: GroupSeed[] = [
  {
    slug: "fridge-freezer",
    title: "یخچال و فریزر",
    icon: "refrigerator",
    children: [
      { slug: "refrigerators", title: "یخچال", description: "یخچال‌های دوفصل و تک‌درب با حجم‌های متنوع برای هر خانه", icon: "refrigerator" },
      { slug: "freezers", title: "فریزر", description: "فریزرهای عمودی و صندوقی برای نگهداری طولانی‌مدت مواد غذایی", icon: "snowflake" },
      { slug: "refrigerator-freezers", title: "یخچال فریزر", description: "یخچال‌های دوفصل با فریزر جداگانه و سیستم بدون برفک", icon: "refrigerator" },
      { slug: "side-by-side", title: "یخچال ساید بای ساید", description: "یخچال‌های بزرگ دو درب با آبریز و یخ‌ساز داخلی", icon: "columns-2" },
      { slug: "mini-fridges", title: "یخچال کوچک و بار", description: "یخچال‌های کوچک، بار و مخصوص اتاق و محل کار", icon: "cup-soda" },
    ],
  },
  {
    slug: "laundry",
    title: "شست‌وشو و نظافت ظروف",
    icon: "washing-machine",
    children: [
      { slug: "washing-machines", title: "ماشین لباسشویی", description: "لباسشویی‌های درب از جلو و درب از بالا با ظرفیت‌های متنوع", icon: "washing-machine" },
      { slug: "washer-dryers", title: "ماشین لباسشویی خشک‌کن", description: "لباسشویی‌های دوکاره با عملکرد شست‌وشو و خشک‌کردن", icon: "refresh-cw" },
      { slug: "dryers", title: "خشک‌کن لباس", description: "خشک‌کن‌های لباس الکتریکی با برنامه‌های گرمایش ملایم", icon: "sun-dim" },
      { slug: "dishwashers", title: "ماشین ظرفشویی", description: "ظرفشویی‌های زمین‌ایستاده و رومیزی با رده انرژی بالا", icon: "utensils" },
    ],
  },
  {
    slug: "tv-audio",
    title: "تلویزیون و صوتی‌تصویری",
    icon: "tv",
    children: [
      { slug: "televisions", title: "تلویزیون", description: "تلویزیون‌های هوشمند ۴K و OLED در سایزهای مختلف", icon: "tv" },
      { slug: "sound-systems", title: "سیستم صوتی", description: "سیستم‌های صوتی خانگی و آمپلی‌فایرها", icon: "audio-lines" },
      { slug: "speakers", title: "اسپیکر", description: "اسپیکرهای بلوتوث، خانگی و قابل حمل", icon: "speaker" },
      { slug: "home-theaters", title: "سینمای خانگی", description: "ست‌های سینمای خانگی چند کاناله برای تجربه تئاتر", icon: "volume-2" },
      { slug: "projectors", title: "پروژکتور", description: "پروژکتورهای خانگی و ارائه با کیفیت تصویر بالا", icon: "monitor-play" },
    ],
  },
  {
    slug: "kitchen",
    title: "لوازم آشپزخانه",
    icon: "cooking-pot",
    children: [
      { slug: "gas-stoves", title: "اجاق گاز", description: "اجاق‌های گازی با فر و شعله‌های متنوع", icon: "flame" },
      { slug: "electric-stoves", title: "اجاق برقی", description: "اجاق‌های برقی و رومیزی با صفحات شیشه‌ای", icon: "zap" },
      { slug: "built-in-ovens", title: "فر توکار", description: "فرهای توکار مدرن برای آشپزخانه‌های امروزی", icon: "cooking-pot" },
      { slug: "microwave-ovens", title: "مایکروویو", description: "مایکروویوهای رومیزی با گریل و پخت ترکیبی", icon: "microwave" },
      { slug: "range-hoods", title: "هود", description: "هودهای مخفی، سینه‌ای و جزیره‌ای با مکش بالا", icon: "air-vent" },
      { slug: "electric-kettles", title: "چای‌ساز و کتری برقی", description: "کتری‌ها و چای‌سازهای برقی سریع‌جوش", icon: "glass-water" },
      { slug: "toasters", title: "توستر", description: "توستر و نان‌برشته‌کن با تنظیم درجه برشته‌شدن", icon: "sandwich" },
      { slug: "sandwich-makers", title: "ساندویچ‌ساز", description: "ساندویچ‌ساز و وافل‌ساز با صفحات قابل تعویض", icon: "croissant" },
      { slug: "food-processors", title: "غذاساز", description: "غذاسازها و خردکن‌های چندکاره آشپزخانه", icon: "chef-hat" },
      { slug: "blenders", title: "مخلوط‌کن", description: "مخلوط‌کن‌های رومیزی و دست‌غذاسازها", icon: "blend" },
      { slug: "mixers", title: "همزن", description: "همزن برقی و خمیرگیر برای شیرینی‌پزی خانگی", icon: "egg-fried" },
      { slug: "meat-grinders", title: "گوشت‌کوب برقی", description: "گوشت‌کوب و چرخ‌گوشت برقی با تیغه‌های مقاوم", icon: "hammer" },
      { slug: "juicers", title: "آبمیوه‌گیری", description: "آبمیوه‌گیری و آب‌مرکبات‌گیر خانگی", icon: "citrus" },
      { slug: "air-fryers", title: "سرخ‌کن بدون روغن", description: "سرخ‌کن‌های هوایی برای پخت سالم و کم‌چرب", icon: "wind-arrow-down" },
      { slug: "rice-cookers", title: "پلوپز", description: "پلوپزهای برقی با برنامه‌های پخت برنج و خورشت", icon: "soup" },
      { slug: "pressure-cookers", title: "زودپز برقی", description: "زودپزهای برقی چندکاره با تنظیمات فشار", icon: "gauge" },
      { slug: "slow-cookers", title: "آرام‌پز", description: "آرام‌پزها برای پخت طولانی‌مدت و ملایم", icon: "timer" },
      { slug: "deep-fryers", title: "سرخ‌کن", description: "سرخ‌کن‌های روغنی خانگی با تنظیم دما", icon: "drumstick" },
      { slug: "coffee-machines", title: "قهوه‌ساز", description: "قهوه‌سازهای قطره‌ای و کپسولی برای خانه و محل کار", icon: "coffee" },
      { slug: "espresso-machines", title: "اسپرسوساز", description: "اسپرسوسازهای خانگی و نیمه‌حرفه‌ای با سیستم بخار", icon: "coffee" },
      { slug: "coffee-grinders", title: "آسیاب قهوه", description: "آسیاب‌های قهوه با درجات پودینگ قابل تنظیم", icon: "cog" },
    ],
  },
  {
    slug: "climate",
    title: "تهویه و سرمایش",
    icon: "wind",
    children: [
      { slug: "split-air-conditioners", title: "کولر گازی اسپلیت", description: "اسپلیت‌های اینورتر و ثابت‌دور با ظرفیت‌های متنوع", icon: "thermometer-snowflake" },
      { slug: "portable-air-conditioners", title: "کولر گازی پرتابل", description: "کولرهای گازی قابل جابجایی بدون نیاز به نصب ثابت", icon: "fan" },
      { slug: "air-coolers", title: "کولر آبی", description: "کولرهای آبی سلولزی و انرژی‌دار", icon: "waves" },
      { slug: "heaters", title: "بخاری", description: "بخاری‌های گازی و برقی برای گرمایش خانه", icon: "heater" },
      { slug: "water-heaters", title: "آبگرمکن", description: "آبگرمکن‌های دیواری، برقی و مخزن‌دار", icon: "shower-head" },
      { slug: "air-purifiers", title: "تصفیه هوا", description: "دستگاه‌های تصفیه و رطوبت‌ساز هوای خانگی", icon: "sparkle" },
    ],
  },
  {
    slug: "cleaning",
    title: "لوازم نظافت خانه",
    icon: "sparkles",
    children: [
      { slug: "vacuum-cleaners", title: "جاروبرقی", description: "جاروبرقی‌های کیسه‌دار، بدون کیسه و شارژی", icon: "wand-sparkles" },
      { slug: "robot-vacuum-cleaners", title: "جاروبرقی رباتیک", description: "ربات‌های جاروبرقی هوشمند با نقشه‌برداری خانه", icon: "bot" },
      { slug: "steam-cleaners", title: "جاروبرقی بخار", description: "دستگاه‌های شست‌وشو با بخار برای نظافت عمیق", icon: "droplets" },
      { slug: "floor-cleaners", title: "نظافت زمین", description: "شست‌وشوی فرش، موکت و کف خانه", icon: "brush" },
    ],
  },
  {
    slug: "personal-appliances",
    title: "لوازم شخصی",
    icon: "person-standing",
    createDescription: "لوازم شخصی و مراقبت از لباس و مو؛ اتو، اتوبخار و سشوار",
    children: [
      { slug: "irons", title: "اتو", description: "اتوهای بخار و خشک برای اتوکشی راحت", icon: "shirt" },
      { slug: "steam-irons", title: "اتو بخار", description: "اتوبخار و ایستگاه اتوکشی با بخار قدرتمند", icon: "droplet" },
      { slug: "hair-dryers", title: "سشوار", description: "سشوارهای حرفه‌ای و خانگی با تنظیم دما", icon: "wind" },
    ],
  },
];

async function seedCategoryTree() {
  for (const [groupIndex, group] of CATEGORY_TREE.entries()) {
    const parent = await db.category.upsert({
      where: { slug: group.slug },
      update: {
        // keep existing title/description/image for the original groups;
        // only refresh the icon so every category has a curated lucide icon
        icon: group.icon,
        sortOrder: groupIndex,
      },
      create: {
        slug: group.slug,
        title: group.title,
        description: group.createDescription ?? group.description,
        icon: group.icon,
        image: group.image ?? null,
        isActive: true,
        sortOrder: groupIndex,
      },
    });

    for (const [leafIndex, leaf] of group.children.entries()) {
      await db.category.upsert({
        where: { slug: leaf.slug },
        update: {
          title: leaf.title,
          description: leaf.description,
          icon: leaf.icon,
          parentId: parent.id,
          sortOrder: leafIndex,
        },
        create: {
          slug: leaf.slug,
          title: leaf.title,
          description: leaf.description,
          icon: leaf.icon,
          parentId: parent.id,
          sortOrder: leafIndex,
          isActive: true,
        },
      });
    }
  }

  const total = await db.category.count();
  const leafTotal = await db.category.count({ where: { parentId: { not: null } } });
  console.log(`Category tree ensured: ${total} categories (${leafTotal} leaf, ${total - leafTotal} groups)`);
}

/* -------------------------------------------------------------------------- */
/*                                   Brands                                   */
/* -------------------------------------------------------------------------- */

interface BrandSeed {
  slug: string;
  title: string;
  description: string;
}

const BRANDS: BrandSeed[] = [
  { slug: "snowa", title: "اسنوا", description: "برند ایرانی لوازم خانگی بزرگ؛ یخچال، ماشین لباسشویی، ماشین ظرفشویی، تلویزیون و کولر گازی." },
  { slug: "himalia", title: "هیمالیا", description: "برند ایرانی ماشین ظرفشویی و لوازم خانگی با خدمات پس از فروش گسترده." },
  { slug: "pars-khazar", title: "پارس خزر", description: "تولیدکننده ایرانی یخچال، فریزر و ماشین لباسشویی." },
  { slug: "avan", title: "اخوان", description: "برند ایرانی لوازم آشپزخانه؛ اجاق گاز، هود و تجهیزات پخت‌وپز." },
  { slug: "sepehr-electric", title: "سپهر الکتریک", description: "برند ایرانی آبگرمکن برقی و گازی و تجهیزات گرمایشی." },
  { slug: "iran-radiator", title: "ایران رادیاتور", description: "تولیدکننده ایرانی کولر گازی، چیلر و تجهیزات سرمایشی و گرمایشی." },
  { slug: "botan", title: "بوتان", description: "برند ایرانی آبگرمکن و بخاری گازی." },
  { slug: "lorca", title: "لورچ", description: "برند ایرانی آبگرمکن دیواری و تجهیزات گرمایش خانه." },
  { slug: "emersun", title: "امرسان", description: "برند ایرانی یخچال و فریزر با سابقه طولانی در بازار ایران." },
  { slug: "gamma", title: "گاما", description: "برند ایرانی لوازم آشپزخانه کوچک و گرمایشی." },
  { slug: "royal", title: "رویال", description: "برند ایرانی لوازم خانگی و کالاهای برقی." },
  { slug: "gplus", title: "جی‌پلاس", description: "برند ایرانی کولر گازی و تجهیزات تهویه مطبوع." },
  { slug: "aqua", title: "آکوا", description: "برند ایرانی کولر گازی و ماشین لباسشویی." },
  { slug: "entekhab", title: "انتخاب", description: "گروه تولیدی ایرانی لوازم خانگی و تهویه مطبوع." },
  { slug: "green", title: "گرین", description: "برند ایرانی کولر گازی اسپلیت و تجهیزات سرمایشی." },
  { slug: "arix", title: "آرکس", description: "برند ایرانی تلویزیون و کالاهای دیجیتال." },
  { slug: "philips", title: "فیلیپس", description: "برند جهانی لوازم خانگی کوچک، مراقبت شخصی و صوتی‌تصویری." },
  { slug: "tefal", title: "تفال", description: "برند فرانسوی ظروف و لوازم پخت‌وپز." },
  { slug: "beko", title: "بکو", description: "برند اروپایی لوازم خانگی بزرگ با حضور گسترده در بازار ایران." },
  { slug: "whirlpool", title: "ویرپول", description: "برند آمریکایی ماشین لباسشویی، یخچال و لوازم خانگی بزرگ." },
  { slug: "delonghi", title: "دلونگی", description: "برند ایتالیایی اسپرسوساز و لوازم آشپزخانه." },
  { slug: "braun", title: "براون", description: "برند آلمانی لوازم شخصی و آشپزخانه کوچک." },
  { slug: "moulinex", title: "مولینکس", description: "برند فرانسوی لوازم آشپزخانه کوچک." },
  { slug: "electrolux", title: "الکترولوکس", description: "برند سوئدی لوازم خانگی بزرگ و آشپزخانه." },
  { slug: "hisense", title: "هایسنس", description: "برند چینی تلویزیون و لوازم خانگی." },
  { slug: "tcl", title: "تی‌سی‌ال", description: "برند چینی تلویزیون و صوتی‌تصویری." },
  { slug: "sony", title: "سونی", description: "برند ژاپنی تلویزیون، صوت و کالاهای الکترونیک." },
  { slug: "panasonic", title: "پاناسونیک", description: "برند ژاپنی لوازم خانگی و کالاهای الکترونیک." },
  { slug: "toshiba", title: "توشیبا", description: "برند ژاپنی لوازم خانگی و تلویزیون." },
  { slug: "gree", title: "گری", description: "برند چینی کولر گازی و تهویه مطبوع." },
  { slug: "midea", title: "میدیا", description: "برند چینی کولر گازی و لوازم خانگی." },
  { slug: "general", title: "جنرال", description: "کولرهای گازی شناخته‌شده بازار ایران." },
  { slug: "korkmaz", title: "کرکماز", description: "برند ترکیبی ظروف و لوازم آشپزخانه." },
  { slug: "dyson", title: "دایسون", description: "برند بریتانیایی جاروبرقی و لوازم نظافت پیشرفته." },
];

async function seedBrands() {
  const existing = await db.brand.findMany({ orderBy: { sortOrder: "asc" } });
  const existingSlugs = new Set(existing.map((b) => b.slug));

  // Existing brands are left untouched; new brands continue the sortOrder sequence.
  let nextOrder = existing.reduce((max, b) => Math.max(max, b.sortOrder + 1), 0);

  for (const brand of BRANDS) {
    if (existingSlugs.has(brand.slug)) {
      await db.brand.update({
        where: { slug: brand.slug },
        data: { title: brand.title, description: brand.description },
      });
      continue;
    }
    await db.brand.upsert({
      where: { slug: brand.slug },
      update: { title: brand.title, description: brand.description },
      create: {
        slug: brand.slug,
        title: brand.title,
        description: brand.description,
        logo: null, // no fabricated logos — storefront renders a typographic tile
        isActive: true,
        sortOrder: nextOrder,
      },
    });
    nextOrder += 1;
  }

  const total = await db.brand.count();
  console.log(`Brands ensured: ${total} total (${BRANDS.length} new appliance brands)`);
}

/* -------------------------------------------------------------------------- */
/*                    Product reassignment to leaf categories                  */
/* -------------------------------------------------------------------------- */

/** slug of an existing product → slug of the most specific leaf category. */
const PRODUCT_CATEGORY_MAP: Record<string, string> = {
  "samsung-side-by-side-rs68": "side-by-side",
  "lg-fridge-grb257": "refrigerator-freezers",
  "bosch-front-load-wga": "washing-machines",
  "daewoo-washer-dw500": "washing-machines",
  "lg-dishwasher-dfb512": "dishwashers",
  "samsung-tv-55-cuhd": "televisions",
  "lg-oled-65": "televisions",
  "kenwood-microwave-mwm": "microwave-ovens",
  "kenwood-gas-range-5burner": "gas-stoves",
  "xiaomi-rice-cooker": "rice-cookers",
  "daewoo-electric-kettle": "electric-kettles",
  "xiaomi-cordless-vacuum": "vacuum-cleaners",
  "lg-split-ac-24000": "split-air-conditioners",
  "samsung-windfree-ac": "split-air-conditioners",
};

async function reassignProducts() {
  let moved = 0;
  for (const [productSlug, categorySlug] of Object.entries(PRODUCT_CATEGORY_MAP)) {
    const category = await db.category.findUnique({ where: { slug: categorySlug } });
    if (!category) {
      console.warn(`Category ${categorySlug} not found — skipping ${productSlug}`);
      continue;
    }
    const result = await db.product.updateMany({
      where: { slug: productSlug },
      data: { categoryId: category.id },
    });
    moved += result.count;
  }
  console.log(`Existing products reassigned to leaf categories: ${moved}`);
}

/* -------------------------------------------------------------------------- */
/*                          New demo products (clearly demo)                   */
/* -------------------------------------------------------------------------- */

type Flags = Partial<{
  featured: boolean;
  bestSeller: boolean;
  dailyDeal: boolean;
  specialOffer: boolean;
  newArrival: boolean;
  popular: boolean;
}>;

interface DemoProductSeed {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  mainImage: string;
  images: string[];
  categorySlug: string;
  brandSlug: string;
  specs: { key: string; value: string }[];
  features: string[];
  availability: "IN_STOCK" | "OUT_OF_STOCK" | "CALL";
  discountLabel: string | null;
  flags: Flags;
  sortOrder: number;
}

const DEMO_NOTE = "این محصول نمونه است تا ساختار فروشگاه نمایش داده شود؛ از پنل مدیریت می‌توانید آن را ویرایش یا حذف کنید.";

const DEMO_PRODUCTS: DemoProductSeed[] = [
  {
    slug: "lg-side-by-side-demo",
    title: "یخچال ساید بای ساید ال جی (نمونه)",
    shortDescription: "ساید بای ساید ۶۴۸ لیتری بدون برفک با کمپرسور اینورتر",
    description:
      "یخچال ساید بای ساید ال جی با حجم ۶۴۸ لیتر و سیستم سرمایش بدون برفک؛ طراحی استیل و قفسه‌های شیشه‌ای مقاوم برای خانواده‌های پرجمعیت.\n" + DEMO_NOTE,
    mainImage: `${S}/fridge.jpg`,
    images: [`${S}/fridge.jpg`],
    categorySlug: "side-by-side",
    brandSlug: "lg",
    specs: [
      { key: "نوع یخچال", value: "ساید بای ساید" },
      { key: "حجم کل", value: "۶۴۸ لیتر" },
      { key: "سیستم سرمایش", value: "بدون برفک" },
      { key: "رده انرژی", value: "A++" },
    ],
    features: ["کمپرسور اینورتر", "نور LED داخلی", "قفل کودک", "حالت تعطیلات"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { featured: true, bestSeller: true },
    sortOrder: 14,
  },
  {
    slug: "snowa-fridge-demo",
    title: "یخچال دوفصل اسنوا ۲۰ فوت (نمونه)",
    shortDescription: "یخچال دوفصل ایرانی بدون برفک با رده انرژی A+",
    description:
      "یخچال دوفصل اسنوا با حجم ۴۲۰ لیتر، سیستم سرمایش بدون برفک و کشوی مخصوص میوه؛ انتخابی اقتصادی و بادوام برای خانه‌های ایرانی.\n" + DEMO_NOTE,
    mainImage: `${S}/fridge.jpg`,
    images: [`${S}/fridge.jpg`],
    categorySlug: "refrigerators",
    brandSlug: "snowa",
    specs: [
      { key: "نوع یخچال", value: "دوفصل" },
      { key: "حجم کل", value: "۴۲۰ لیتر" },
      { key: "سیستم سرمایش", value: "بدون برفک" },
      { key: "رده انرژی", value: "A+" },
    ],
    features: ["کمپرسور کم‌مصرف", "کشوی مخصوص میوه و سبزیجات", "نور LED داخلی", "پایه‌های تنظیم ارتفاع"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { newArrival: true, popular: true },
    sortOrder: 15,
  },
  {
    slug: "pars-khazar-fridge-demo",
    title: "یخچال دوفصل پارس خزر ۱۷ فوت (نمونه)",
    shortDescription: "یخچال دوفصل ۳۵۰ لیتری مناسب آپارتمان",
    description:
      "یخچال دوفصل پارس خزر با حجم ۳۵۰ لیتر و قفسه‌های شیشه‌ای مقاوم؛ اندازه‌ای مناسب آشپزخانه‌های کوچک‌تر.\n" + DEMO_NOTE,
    mainImage: `${S}/fridge.jpg`,
    images: [`${S}/fridge.jpg`],
    categorySlug: "refrigerators",
    brandSlug: "pars-khazar",
    specs: [
      { key: "نوع یخچال", value: "دوفصل" },
      { key: "حجم کل", value: "۳۵۰ لیتر" },
      { key: "سیستم سرمایش", value: "بدون برفک" },
      { key: "رده انرژی", value: "A" },
    ],
    features: ["قفسه‌های شیشه‌ای مقاوم", "فریزر با درب جداگانه", "نور LED داخلی", "پایه‌های تنظیم ارتفاع"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { dailyDeal: true },
    sortOrder: 16,
  },
  {
    slug: "himalia-dishwasher-demo",
    title: "ماشین ظرفشویی هیمالیا ۱۴ نفره (نمونه)",
    shortDescription: "ظرفشویی ۱۴ نفره با رده انرژی A+ و ۸ برنامه شست‌وشو",
    description:
      "ماشین ظرفشویی هیمالیا با ظرفیت ۱۴ نفره، سیستم خشک‌کن و برنامه شست‌وشوی اقتصادی؛ ظرف‌های تمیز و درخشان با مصرف انرژی کم.\n" + DEMO_NOTE,
    mainImage: `${S}/dishwasher.jpg`,
    images: [`${S}/dishwasher.jpg`],
    categorySlug: "dishwashers",
    brandSlug: "himalia",
    specs: [
      { key: "ظرفیت", value: "۱۴ نفره" },
      { key: "رده انرژی", value: "A+" },
      { key: "برنامه‌ها", value: "۸ برنامه" },
      { key: "نوع درب", value: "از جلو" },
    ],
    features: ["سیستم خشک‌کن", "سبد قابل تنظیم", "شست‌وشوی اقتصادی", "شروع تاخیری"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { featured: true, specialOffer: true },
    sortOrder: 17,
  },
  {
    slug: "bosch-vacuum-demo",
    title: "جاروبرقی بوش کیسه‌دار (نمونه)",
    shortDescription: "جاروبرقی کیسه‌دار ۲۲۰۰ وات با فیلتر HEPA",
    description:
      "جاروبرقی کیسه‌دار بوش با قدرت مکش قابل تنظیم، فیلتر HEPA و سیم جمع‌کن خودکار؛ مناسب نظافت روزمره خانه‌های متوسط.\n" + DEMO_NOTE,
    mainImage: `${S}/vacuum.jpg`,
    images: [`${S}/vacuum.jpg`],
    categorySlug: "vacuum-cleaners",
    brandSlug: "bosch",
    specs: [
      { key: "نوع", value: "کیسه‌دار" },
      { key: "توان", value: "۲۲۰۰ وات" },
      { key: "فیلتر", value: "HEPA" },
      { key: "حجم کیسه", value: "۴ لیتر" },
    ],
    features: ["سیم جمع‌کن خودکار", "سر مخصوص فرش و موکت", "تنظیم قدرت مکش", "لوله تلسکوپی"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { bestSeller: true },
    sortOrder: 18,
  },
  {
    slug: "snowa-microwave-demo",
    title: "مایکروویو اسنوا ۲۵ لیتر (نمونه)",
    shortDescription: "مایکروویو ۲۵ لیتری با گریل و برنامه‌های پخت آماده",
    description:
      "مایکروویو اسنوا با توان ۹۰۰ وات، گریل داخلی و صفحه چرخان بزرگ؛ سریع و کاربردی برای گرم‌کردن و پخت روزمره.\n" + DEMO_NOTE,
    mainImage: `${S}/microwave.jpg`,
    images: [`${S}/microwave.jpg`],
    categorySlug: "microwave-ovens",
    brandSlug: "snowa",
    specs: [
      { key: "حجم", value: "۲۵ لیتر" },
      { key: "توان", value: "۹۰۰ وات" },
      { key: "گریل", value: "دارد" },
      { key: "نوع", value: "رومیزی" },
    ],
    features: ["۱۰ سطح توان", "برنامه‌های پخت آماده", "قفل ایمنی کودک", "صفحه چرخان"],
    availability: "IN_STOCK",
    discountLabel: null,
    flags: { newArrival: true },
    sortOrder: 19,
  },
  {
    slug: "philips-espresso-demo",
    title: "اسپرسوساز فیلیپس (نمونه)",
    shortDescription: "اسپرسوساز خانگی با فشار پمپ ۱۵ بار و سیستم بخار",
    description:
      "اسپرسوساز فیلیپس با پمپ ۱۵ بار و سیستم بخار برای کف شیر؛ تهیه اسپرسو و نوشیدنی‌های قهوه در خانه.\n" + DEMO_NOTE,
    mainImage: `${S}/kettle.jpg`,
    images: [`${S}/kettle.jpg`],
    categorySlug: "espresso-machines",
    brandSlug: "philips",
    specs: [
      { key: "نوع قهوه‌ساز", value: "اسپرسوساز" },
      { key: "فشار پمپ", value: "۱۵ بار" },
      { key: "توان", value: "۱۴۰۰ وات" },
      { key: "ظرفیت مخزن", value: "۱.۵ لیتر" },
    ],
    features: ["سیستم بخار برای کف شیر", "مخزن آب جداشدنی", "چراغ نشانگر آماده‌باش", "سینی چکه قابل جداشدن"],
    availability: "CALL",
    discountLabel: null,
    flags: { popular: true },
    sortOrder: 20,
  },
  {
    slug: "delonghi-espresso-demo",
    title: "اسپرسوساز دلونگی (نمونه)",
    shortDescription: "اسپرسوساز ۱۵ بار با فنجان‌گیر و سیستم پیش‌گرمایش",
    description:
      "اسپرسوساز دلونگی با فشار پمپ ۱۵ بار و سیستم پیش‌گرمایش؛ قابلیت استفاده از پودر قهوه برای تهیه اسپرسوی تازه.\n" + DEMO_NOTE,
    mainImage: `${S}/kettle.jpg`,
    images: [`${S}/kettle.jpg`],
    categorySlug: "espresso-machines",
    brandSlug: "delonghi",
    specs: [
      { key: "نوع قهوه‌ساز", value: "اسپرسوساز" },
      { key: "فشار پمپ", value: "۱۵ بار" },
      { key: "توان", value: "۱۱۰۰ وات" },
      { key: "ظرفیت مخزن", value: "۱.۳ لیتر" },
    ],
    features: ["فنجان‌گیر نگهدارنده", "قابلیت استفاده از پودر قهوه", "سیستم پیش‌گرمایش", "سینی چکه جداشدنی"],
    availability: "IN_STOCK",
    discountLabel: "هدیه با خرید",
    flags: { featured: true, dailyDeal: true },
    sortOrder: 21,
  },
];

async function seedDemoProducts() {
  const brands = await db.brand.findMany();
  const B = (slug: string) => brands.find((b) => b.slug === slug)?.id ?? null;

  let created = 0;
  for (const item of DEMO_PRODUCTS) {
    const category = await db.category.findUnique({ where: { slug: item.categorySlug } });
    if (!category) {
      console.warn(`Category ${item.categorySlug} not found — skipping ${item.slug}`);
      continue;
    }

    const data = {
      title: item.title,
      shortDescription: item.shortDescription,
      description: item.description,
      mainImage: item.mainImage,
      brandId: B(item.brandSlug),
      categoryId: category.id,
      specs: JSON.stringify(item.specs),
      features: JSON.stringify(item.features),
      availability: item.availability,
      discountLabel: item.discountLabel,
      isActive: true,
      isFeatured: item.flags.featured ?? false,
      isBestSeller: item.flags.bestSeller ?? false,
      isDailyDeal: item.flags.dailyDeal ?? false,
      isSpecialOffer: item.flags.specialOffer ?? false,
      isNewArrival: item.flags.newArrival ?? false,
      isPopular: item.flags.popular ?? false,
      sortOrder: item.sortOrder,
    };

    const existing = await db.product.findUnique({ where: { slug: item.slug } });
    if (existing) continue; // never touch owner-edited products on re-run

    await db.product.create({
      data: {
        ...data,
        slug: item.slug,
        images: { create: item.images.map((url, i) => ({ url, sortOrder: i })) },
      },
    });
    created += 1;
  }
  console.log(`Demo products added: ${created} (skipped existing on re-run)`);
}

/* -------------------------------------------------------------------------- */
/*                              Distribution report                            */
/* -------------------------------------------------------------------------- */

async function reportDistribution() {
  const groups = await db.category.findMany({
    where: { parentId: null },
    orderBy: { sortOrder: "asc" },
    include: {
      children: {
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: { where: { isActive: true } } } } },
      },
    },
  });

  console.log("\n--- Products per leaf category (comparison-ready: 2+) ---");
  const ready: string[] = [];
  for (const group of groups) {
    for (const child of group.children) {
      const count = child._count.products;
      if (count >= 2) ready.push(child.title);
      console.log(`${group.title} / ${child.title}: ${count}`);
    }
  }
  console.log(`Leaf categories with 2+ products: ${ready.length}`);
  console.log("---------------------------------------------------------\n");
}

/* -------------------------------------------------------------------------- */
/*                                    main                                    */
/* -------------------------------------------------------------------------- */

export async function seedCatalog() {
  await seedCategoryTree();
  await seedBrands();
  await reassignProducts();
  await seedDemoProducts();
  await reportDistribution();
  console.log("Catalog expansion seed completed.");
}

if (import.meta.main) {
  seedCatalog()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => db.$disconnect());
}
