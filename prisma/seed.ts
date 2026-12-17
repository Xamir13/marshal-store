/**
 * BLUE HOME seed script — idempotent.
 * - Bootstraps the ADMIN account from ADMIN_PHONE / ADMIN_PASSWORD env vars.
 * - Creates a demo customer for testing.
 * - Fills clearly-labeled placeholder site settings.
 * - Creates demo catalog content (categories, brands, products, banners,
 *   stories, videos, buying guides) that the store owner can replace from
 *   the admin dashboard.
 *
 * Run: bun prisma/seed.ts   (or bun run db:seed)
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { seedCatalog } from "./seed-catalog";

const db = new PrismaClient();

const S = "/uploads/seed";

async function seedAdmin() {
  const phone = process.env.ADMIN_PHONE;
  const password = process.env.ADMIN_PASSWORD;
  if (!phone || !password) {
    console.warn("ADMIN_PHONE / ADMIN_PASSWORD not set — admin bootstrap skipped.");
    return;
  }
  if (password.length < 12 || password === "CHANGE_ME_Strong1") {
    throw new Error("ADMIN_PASSWORD must be a unique password with at least 12 characters.");
  }
  if (!/^09\d{9}$/.test(phone)) {
    throw new Error("ADMIN_PHONE must be a valid 11-digit Iranian mobile number (09xxxxxxxxx).");
  }
  await db.user.upsert({
    where: { phone },
    update: { role: "ADMIN" }, // keep existing password if admin already rotated it
    create: {
      firstName: "مدیر",
      lastName: "فروشگاه",
      phone,
      passwordHash: hashPassword(password),
      role: "ADMIN",
      mustChangePassword: true,
    },
  });
  console.log(`Admin ensured: ${phone} (must change password on first login)`);
}

async function seedDemoCustomer() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_DEMO_CUSTOMER !== "true") {
    console.log("Production demo customer skipped (set SEED_DEMO_CUSTOMER=true to opt in).");
    return;
  }
  await db.user.upsert({
    where: { phone: "09121111111" },
    update: {},
    create: {
      firstName: "مشتری",
      lastName: "نمونه",
      phone: "09121111111",
      passwordHash: hashPassword("User@12345"),
      role: "CUSTOMER",
    },
  });
  console.log("Demo customer ensured: 09121111111 / User@12345");
}

async function seedSettings() {
  const defaults = {
    aboutUs:
      "فروشگاه بلو هوم فروشنده لوازم خانگی و کالاهای الکترونیک است.\nهدف ما انتخاب آسان، اطلاعات شفاف و پاسخ‌گویی سریع به شماست.\n\n(این متن نمونه است؛ از پنل مدیریت > تنظیمات سایت آن را با متن واقعی فروشگاه جایگزین کنید.)",
    contactPhone: "09120000000",
    address: "اصفهان، خیابان هاتف، کوچه یخچال، فروشگاه صالحی",
    email: "info@blue-home.example",
    footerText:
      "فروشگاه بلو هوم؛ مرجع خرید لوازم خانگی و کالاهای الکترونیک با استعلام قیمت تلفنی و پشتیبانی حرفه‌ای.",
    quickLinks: JSON.stringify([
      { title: "پیشنهادهای شگفت‌انگیز", href: "/daily-deals", icon: "zap" },
      { title: "پرفروش‌ترین‌ها", href: "/best-sellers", icon: "trending-up" },
      { title: "پیشنهادهای ویژه", href: "/offers", icon: "badge-percent" },
      { title: "جدیدترین محصولات", href: "/new-arrivals", icon: "sparkles" },
      { title: "تخفیف‌دارها", href: "/products?flag=discount", icon: "percent" },
      { title: "محبوب‌ترین‌ها", href: "/products?flag=popular", icon: "heart" },
    ]),
  };

  const row = await db.siteSettings.findUnique({ where: { id: 1 } });
  if (!row) {
    await db.siteSettings.create({ data: { id: 1, ...defaults } });
  } else {
    // Fill only the empty fields so real admin edits are preserved.
    const patch: Record<string, string> = {};
    for (const [key, value] of Object.entries(defaults)) {
      const current = (row as unknown as Record<string, string | null>)[key];
      if (current === null || current === undefined) patch[key] = value;
    }
    if (Object.keys(patch).length > 0) {
      await db.siteSettings.update({ where: { id: 1 }, data: patch });
    }
  }

  const socialCount = await db.socialLink.count();
  if (socialCount === 0) {
    await db.socialLink.createMany({
      data: [
        { platform: "instagram", url: "#", icon: "instagram", sortOrder: 0, isActive: true },
        { platform: "telegram", url: "#", icon: "telegram", sortOrder: 1, isActive: true },
        { platform: "whatsapp", url: "#", icon: "whatsapp", sortOrder: 2, isActive: true },
      ],
    });
  }
  console.log("Settings + placeholder social links ensured");
}

async function seedBuyingGuides() {
  const count = await db.buyingGuide.count();
  if (count > 0) return;
  await db.buyingGuide.createMany({
    data: [
      {
        title: "چطور یخچال مناسب خانه را انتخاب کنیم؟",
        content:
          "۱. حجم موردنیاز را بر اساس تعداد افراد خانواده تخمین بزنید؛ برای خانواده‌های ۳ تا ۴ نفره یخچال‌های ۲۰ تا ۲۵ فوت معمولاً کافی است.\n۲. نوع یخچال (ساید بای ساید، دوقلو یا تک‌درب) را با فضای آشپزخانه خود بسنجید.\n۳. به سیستم سرمایش بدون برفک، مصرف انرژی و سطح صدا دقت کنید.\n۴. برای اطلاع از قیمت و مدل‌های موجود در فروشگاه بلو هوم، با ما تماس بگیرید.",
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "راهنمای خرید ماشین لباسشویی",
        content:
          "۱. ظرفیت لباسشویی را بر اساس جمع خانواده انتخاب کنید؛ ۷ تا ۹ کیلوگرم برای اکثر خانواده‌ها مناسب است.\n۲. درب از جلو مصرف آب و انرژی کمتری دارد و به پارچه‌ها لطیف‌تر است.\n۳. برنامه‌های شست‌وشوی تخصصی (لباس بچه، درسوزن، ضدحساسیت) برای زندگی روزمره کاربردی‌اند.\n۴. پیش از خرید، ابعاد محیط نصب را دقیق اندازه‌گیری کنید.",
        sortOrder: 1,
        isActive: true,
      },
      {
        title: "نکات مهم پیش از خرید تلویزیون",
        content:
          "۱. اندازه تلویزیون را بر اساس فاصله نشستن انتخاب کنید؛ برای فاصله ۲.۵ متر، سایز ۵۵ تا ۶۵ اینچ پیشنهاد می‌شود.\n۲. رزولوشن 4K امروز استاندارد رایگان‌های هوشمند است.\n۳. سیستم عامل هوشمند و اپلیکیشن‌های پشتیبانی‌شده را بررسی کنید.\n۴. برای مقایسه مدل‌ها و استعلام قیمت، با فروشگاه بلو هوم تماس بگیرید.",
        sortOrder: 2,
        isActive: true,
      },
    ],
  });
  console.log("Buying guides seeded");
}

async function seedCategories() {
  const items = [
    { slug: "fridge-freezer", title: "یخچال و فریزر", description: "یخچال ساید بای ساید، دوقلو و فریزرهای عمودی", image: `${S}/fridge.jpg`, sortOrder: 0 },
    { slug: "laundry", title: "شست‌وشو و نظافت ظروف", description: "ماشین لباسشویی و ماشین ظرفشویی", image: `${S}/washer.jpg`, sortOrder: 1 },
    { slug: "tv-audio", title: "تلویزیون و صوتی‌تصویری", description: "تلویزیون‌های هوشمند و تجهیزات جانبی", image: `${S}/tv.jpg`, sortOrder: 2 },
    { slug: "kitchen", title: "لوازم آشپزخانه", description: "اجاق گاز، مایکروویو، کتری و پلوپز برقی", image: `${S}/microwave.jpg`, sortOrder: 3 },
    { slug: "climate", title: "تهویه و سرمایش", description: "کولر گازی اسپلیت و تجهیزات تهویه", image: `${S}/ac-v2.jpg`, sortOrder: 4 },
    { slug: "cleaning", title: "لوازم نظافت خانه", description: "جاروبرقی و دستگاه‌های نظافت", image: `${S}/vacuum.jpg`, sortOrder: 5 },
  ];
  for (const item of items) {
    await db.category.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log("Categories seeded");
}

async function seedBrands() {
  const items = [
    { slug: "samsung", title: "سامسونگ", description: "برند مطرح کالاهای خانگی و الکترونیک", sortOrder: 0 },
    { slug: "lg", title: "ال جی", description: "لوازم خانگی و تلویزیون‌های هوشمند", sortOrder: 1 },
    { slug: "bosch", title: "بوش", description: "لوازم خانگی رده‌بالا آلمانی", sortOrder: 2 },
    { slug: "daewoo", title: "دوو", description: "کالاهای خانگی متنوع", sortOrder: 3 },
    { slug: "xiaomi", title: "شیائومی", description: "گجت‌های هوشمند خانگی", sortOrder: 4 },
    { slug: "kenwood", title: "کنوود", description: "لوازم آشپزخانه حرفه‌ای", sortOrder: 5 },
  ];
  for (const item of items) {
    await db.brand.upsert({
      where: { slug: item.slug },
      update: {},
      create: item,
    });
  }
  console.log("Brands seeded (demo brands — replace from admin panel)");
}

const sample = { // shared spec helpers
  fridgeSpecs: [
    { key: "نوع یخچال", value: "ساید بای ساید" },
    { key: "حجم کل", value: "۶۱۷ لیتر" },
    { key: "سیستم سرمایش", value: "بدون برفک" },
    { key: "رنگ", value: "استیل" },
  ],
  washerSpecs: [
    { key: "نوع درب", value: "از جلو" },
    { key: "ظرفیت", value: "۹ کیلوگرم" },
    { key: "دور موتور", value: "۱۴۰۰ دور" },
    { key: "رنگ", value: "سفید" },
  ],
  tvSpecs: [
    { key: "اندازه صفحه", value: "۵۵ اینچ" },
    { key: "رزولوشن", value: "4K UHD" },
    { key: "سیستم عامل", value: "هوشمند" },
    { key: "پورت‌ها", value: "۳ عدد HDMI" },
  ],
  genericSpecs: [
    { key: "برند", value: "اصلی" },
    { key: "گارانتی", value: "استعلام تلفنی" },
    { key: "کشور سازنده", value: "استعلام تلفنی" },
  ],
};

async function seedProducts() {
  const [fridgeCat, laundryCat, tvCat, kitchenCat, climateCat, cleaningCat] = await Promise.all([
    db.category.findUnique({ where: { slug: "fridge-freezer" } }),
    db.category.findUnique({ where: { slug: "laundry" } }),
    db.category.findUnique({ where: { slug: "tv-audio" } }),
    db.category.findUnique({ where: { slug: "kitchen" } }),
    db.category.findUnique({ where: { slug: "climate" } }),
    db.category.findUnique({ where: { slug: "cleaning" } }),
  ]);
  const brands = await db.brand.findMany();
  const B = (slug: string) => brands.find((b) => b.slug === slug)?.id ?? null;

  const items = [
    {
      slug: "samsung-side-by-side-rs68",
      title: "یخچال ساید بای ساید سامسونگ مدل RS68",
      shortDescription: "یخچال ساید بای ساید بدون برفک با طراحی استیل و آبریز داخلی",
      description:
        "یخچال ساید بای ساید سامسونگ با حجم ۶۱۷ لیتر، سیستم سرمایش Twin Cooling Plus و آبریز و یخ‌ساز داخلی، گزینه‌ای عالی برای خانواده‌های پرجمعیت است.\nطراحی استیل ضد لک و قفسه‌های شیشه‌ای مقاوم، استفاده روزمره را راحت‌تر می‌کند.\nبرای استعلام قیمت و نحوه خرید با فروشگاه بلو هوم تماس بگیرید.",
      mainImage: `${S}/fridge.jpg`,
      images: [`${S}/fridge.jpg`, `${S}/kitchen-story-v2.jpg`],
      categoryId: fridgeCat?.id,
      brandId: B("samsung"),
      specs: sample.fridgeSpecs,
      features: ["سیستم سرمایش دوگانه", "آبریز و یخ‌ساز داخلی", "مصرف انرژی بهینه", "قفسه شیشه‌ای مقاوم"],
      availability: "IN_STOCK",
      discountLabel: null,
      flags: { featured: true, bestSeller: true },
      sortOrder: 0,
    },
    {
      slug: "lg-fridge-grb257",
      title: "یخچال و فریزر ال جی مدل GR-B257",
      shortDescription: "یخچال دوقلو با کمپرسور اینورتر و نور LED داخلی",
      description:
        "یخچال دوقلو ال جی با کمپرسور اینورتر کم‌مصرف و طراحی کاربردی، انتخابی اقتصادی و بادوام برای خانه‌های ایرانی است.",
      mainImage: `${S}/fridge.jpg`,
      images: [`${S}/fridge.jpg`],
      categoryId: fridgeCat?.id,
      brandId: B("lg"),
      specs: sample.genericSpecs,
      features: ["کمپرسور اینورتر", "چندکشوی مخصوص میوه", "نور LED داخلی"],
      availability: "IN_STOCK",
      flags: { featured: true, newArrival: true },
      sortOrder: 1,
    },
    {
      slug: "bosch-front-load-wga",
      title: "ماشین لباسشویی درب از جلو بوش مدل WGA",
      shortDescription: "لباسشویی ۹ کیلوگرمی با موتور EcoSilence و برنامه‌های تخصصی",
      description:
        "ماشین لباسشویی بوش با ظرفیت ۹ کیلوگرم، دور موتور ۱۴۰۰ و فناوری کاهش صدا؛ مناسب خانواده‌های متوسط و بزرگ.\nبرنامه‌های شست‌وشوی تخصصی از لباس‌های ظریف مراقبت می‌کند.",
      mainImage: `${S}/washer.jpg`,
      images: [`${S}/washer.jpg`, `${S}/washer.jpg`],
      categoryId: laundryCat?.id,
      brandId: B("bosch"),
      specs: sample.washerSpecs,
      features: ["موتور EcoSilence بی‌صدای تقریبی", "برنامه شست‌وشوی سریع ۱۵ دقیقه", "سیستم ضدلک", "قفل کودک"],
      availability: "IN_STOCK",
      discountLabel: "۱۰٪ تخفیف نقدی",
      flags: { featured: true, specialOffer: true },
      sortOrder: 2,
    },
    {
      slug: "daewoo-washer-dw500",
      title: "ماشین لباسشویی دوو مدل DW-500",
      shortDescription: "لباسشویی ۷ کیلوگرمی اقتصادی با راندمان بالا",
      description: "ماشین لباسشویی دوو با طراحی ساده و کاربردی، گزینه‌ای مناسب برای آپارتمان‌های کوچک است.",
      mainImage: `${S}/washer.jpg`,
      images: [`${S}/washer.jpg`],
      categoryId: laundryCat?.id,
      brandId: B("daewoo"),
      specs: sample.washerSpecs,
      features: ["ظرفیت ۷ کیلوگرم", "مصرف آب بهینه", "برنامه‌های متنوع شست‌وشو"],
      availability: "IN_STOCK",
      flags: { popular: true },
      sortOrder: 3,
    },
    {
      slug: "lg-dishwasher-dfb512",
      title: "ماشین ظرفشویی ال جی مدل DFB512",
      shortDescription: "ظرفشویی ۱۴ نفره با رده‌بندی انرژی A++",
      description:
        "ماشین ظرفشویی ال جی با ظرفیت ۱۴ نفره، سیستم خشک‌کن TrueSteam و برنامه شست‌وشوی کوتاه؛ ظرف‌های تمیز و درخشان با مصرف انرژی کم.",
      mainImage: `${S}/dishwasher.jpg`,
      images: [`${S}/dishwasher.jpg`],
      categoryId: laundryCat?.id,
      brandId: B("lg"),
      specs: [
        { key: "ظرفیت", value: "۱۴ نفره" },
        { key: "رده انرژی", value: "A++" },
        { key: "برنامه‌ها", value: "۹ برنامه" },
      ],
      features: ["فناوری TrueSteam", "سبد قابل تنظیم", "نیمه‌بار (Half Load)"],
      availability: "IN_STOCK",
      flags: { featured: true, bestSeller: true },
      sortOrder: 4,
    },
    {
      slug: "samsung-tv-55-cuhd",
      title: "تلویزیون هوشمند ۵۵ اینچ سامسونگ کریستال UHD",
      shortDescription: "تلویزیون ۴K با پردازنده Crystal و طراحی باریک",
      description:
        "تلویزیون هوشمند سامسونگ با رزولوشن 4K و رنگ‌های زنده؛ مناسب پذیرایی و اتاق‌های نشیمن متوسط.\nاز اپلیکیشن‌های محبوب پشتیبانی می‌کند.",
      mainImage: `${S}/tv.jpg`,
      images: [`${S}/tv.jpg`, `${S}/kitchen-story-v2.jpg`],
      categoryId: tvCat?.id,
      brandId: B("samsung"),
      specs: sample.tvSpecs,
      features: ["پردازنده Crystal 4K", "HDR پشتیبانی‌شده", "طراحی بدون قاب یکنواخت"],
      availability: "IN_STOCK",
      discountLabel: "قیمت ویژه تلفنی",
      flags: { featured: true, dailyDeal: true, specialOffer: true },
      sortOrder: 5,
    },
    {
      slug: "lg-oled-65",
      title: "تلویزیون ال جی ۶۵ اینچ OLED",
      shortDescription: "پنل OLED با کنتراست بی‌نظیر برای تجربه سینمای خانگی",
      description: "تلویزیون OLED ال جی با رنگ مشکی عمیق و زاویه دید گسترده؛ انتخاب اول علاقه‌مندان به فیلم و بازی.",
      mainImage: `${S}/tv.jpg`,
      images: [`${S}/tv.jpg`],
      categoryId: tvCat?.id,
      brandId: B("lg"),
      specs: [
        { key: "اندازه صفحه", value: "۶۵ اینچ" },
        { key: "پنل", value: "OLED" },
        { key: "نرخ به‌روزرسانی", value: "۱۲۰ هرتز" },
      ],
      features: ["پنل OLED", "Dolby Vision", "مخصوص بازی با ورودی HDMI 2.1"],
      availability: "CALL",
      flags: { newArrival: true },
      sortOrder: 6,
    },
    {
      slug: "kenwood-microwave-mwm",
      title: "مایکروویو کنوود مدل MWM",
      shortDescription: "مایکروویو ۲۵ لیتری با گریل و عملکرد پخت ترکیبی",
      description: "مایکروویو کنوود با توان ۹۰۰ وات، گریل داخلی و برنامه‌های پخت آماده؛ سریع و کاربردی برای آشپزخانه.",
      mainImage: `${S}/microwave.jpg`,
      images: [`${S}/microwave.jpg`],
      categoryId: kitchenCat?.id,
      brandId: B("kenwood"),
      specs: [
        { key: "حجم", value: "۲۵ لیتر" },
        { key: "توان", value: "۹۰۰ وات" },
        { key: "گریل", value: "دارد" },
      ],
      features: ["۱۰ سطح توان", "صفحه چرخان بزرگ", "قفل ایمنی"],
      availability: "IN_STOCK",
      flags: { featured: true, popular: true },
      sortOrder: 7,
    },
    {
      slug: "kenwood-gas-range-5burner",
      title: "اجاق گاز ۵ شعله کنوود با فر استیل",
      shortDescription: "اجاق گاز استیل با فر کامل و شعله تندسوز",
      description:
        "اجاق گاز ۵ شعله کنوود با بدنه استیل، فر بزرگ با گریل و شعله تندسوز مرکزی؛ مناسب پخت‌های روزمره و مهمانی.",
      mainImage: `${S}/stove.jpg`,
      images: [`${S}/stove.jpg`],
      categoryId: kitchenCat?.id,
      brandId: B("kenwood"),
      specs: [
        { key: "تعداد شعله", value: "۵ شعله" },
        { key: "بدنه", value: "استیل" },
        { key: "فر", value: "کامل با گریل" },
      ],
      features: ["شعله تندسوز مرکزی", "ترموکوپل ایمنی", "دیگ‌پز و کباب‌پز همراه"],
      availability: "IN_STOCK",
      discountLabel: null,
      flags: { featured: true, specialOffer: true },
      sortOrder: 8,
    },
    {
      slug: "xiaomi-rice-cooker",
      title: "پلوپز برقی هوشمند شیائومی",
      shortDescription: "پلوپز ۳ لیتری با برنامه‌های پخت هوشمند از طریق موبایل",
      description: "پلوپز هوشمند شیائومی با رابط کاربری ساده و اتصال به موبایل؛ پخت برنج و خورشت بدون دغدغه.",
      mainImage: `${S}/cooker.jpg`,
      images: [`${S}/cooker.jpg`],
      categoryId: kitchenCat?.id,
      brandId: B("xiaomi"),
      specs: [
        { key: "حجم", value: "۳ لیتر" },
        { key: "اتصال", value: "وای‌فای" },
        { key: "برنامه‌ها", value: "۴۰ برنامه پخت" },
      ],
      features: ["کنترل از طریق اپلیکیشن", "دیگ نچسب سرامیکی", "پخت تاخیری"],
      availability: "IN_STOCK",
      flags: { dailyDeal: true, newArrival: true, popular: true },
      sortOrder: 9,
    },
    {
      slug: "daewoo-electric-kettle",
      title: "کتری برقی دوو مدل ظرفیت بالا",
      shortDescription: "کتری برقی ۱.۸ لیتری با خاموشی خودکار و بدنه استیل",
      description: "کتری برقی دوو با جوش سریع آب، فیلتر ضدرسوب و خاموشی خودکار؛ همراه دم‌کنی مخصوص چای.",
      mainImage: `${S}/kettle.jpg`,
      images: [`${S}/kettle.jpg`],
      categoryId: kitchenCat?.id,
      brandId: B("daewoo"),
      specs: [
        { key: "ظرفیت", value: "۱.۸ لیتر" },
        { key: "توان", value: "۲۲۰۰ وات" },
        { key: "بدنه", value: "استیل" },
      ],
      features: ["خاموشی خودکار", "فیلتر ضدرسوب", "چراغ نشانگر جوش"],
      availability: "IN_STOCK",
      discountLabel: "هدیه با خرید",
      flags: { dailyDeal: true, popular: true },
      sortOrder: 10,
    },
    {
      slug: "xiaomi-cordless-vacuum",
      title: "جاروبرقی شارژی شیائومی مدل دستی و سیم‌دار",
      shortDescription: "جاروبرقی بدون کیسه با قدرت مکش بالا و فیلتر HEPA",
      description:
        "جاروبرقی شارژی شیائومی با وزن سبک و قدرت مکش قابل تنظیم؛ مناسب نظافت روزمره آپارتمان و مبلمان.",
      mainImage: `${S}/vacuum.jpg`,
      images: [`${S}/vacuum.jpg`],
      categoryId: cleaningCat?.id,
      brandId: B("xiaomi"),
      specs: [
        { key: "نوع", value: "شارژی" },
        { key: "فیلتر", value: "HEPA" },
        { key: "زمان کارکرد", value: "۴۵ دقیقه" },
      ],
      features: ["بدون کیسه", "سرهای متنوع", "نشانگر پر شدن مخزن"],
      availability: "IN_STOCK",
      flags: { featured: true, bestSeller: true, newArrival: true },
      sortOrder: 11,
    },
    {
      slug: "lg-split-ac-24000",
      title: "کولر گازی اسپلیت ال جی ۲۴۰۰۰ اینورتر",
      shortDescription: "کولر گازی اینورتر با رده انرژی بالا و عملکرد کم‌صدا",
      description:
        "کولر گازی اسپلیت ال جی با کمپرسور اینورتر و فیلتر ضدحساسیت؛ خنک‌سازی سریع و مصرف انرژی پایین.",
      mainImage: `${S}/ac-v2.jpg`,
      images: [`${S}/ac-v2.jpg`],
      categoryId: climateCat?.id,
      brandId: B("lg"),
      specs: [
        { key: "ظرفیت", value: "۲۴۰۰۰ BTU" },
        { key: "نوع کمپرسور", value: "اینورتر" },
        { key: "گاز مبرد", value: "R410a" },
      ],
      features: ["کمپرسور اینورتر", "فیلتر ضدحساسیت", "عملکرد گرم و سرد"],
      availability: "IN_STOCK",
      discountLabel: "نصب رایگان",
      flags: { featured: true, specialOffer: true, popular: true },
      sortOrder: 12,
    },
    {
      slug: "samsung-windfree-ac",
      title: "کولر گازی سامسونگ وایندفری",
      shortDescription: "خنک‌سازی بدون جریان مستقیم باد با فناوری WindFree",
      description: "کولر گازی سامسونگ با فناوری WindFree برای خنک‌سازی ملایم و یکنواخت؛ مناسب اتاق خواب و فضای کار.",
      mainImage: `${S}/ac-v2.jpg`,
      images: [`${S}/ac-v2.jpg`],
      categoryId: climateCat?.id,
      brandId: B("samsung"),
      specs: sample.genericSpecs,
      features: ["فناوری WindFree", "کنترل از موبایل", "فیلتر ضدباکتری"],
      availability: "CALL",
      flags: { newArrival: true, popular: true },
      sortOrder: 13,
    },
  ];

  for (const item of items) {
    const data = {
      title: item.title,
      shortDescription: item.shortDescription,
      description: item.description,
      mainImage: item.mainImage,
      brandId: item.brandId ?? null,
      categoryId: item.categoryId ?? null,
      specs: JSON.stringify(item.specs),
      features: JSON.stringify(item.features),
      availability: item.availability,
      discountLabel: item.discountLabel ?? null,
      isActive: true,
      isFeatured: item.flags.featured ?? false,
      isBestSeller: item.flags.bestSeller ?? false,
      isDailyDeal: item.flags.dailyDeal ?? false,
      isSpecialOffer: item.flags.specialOffer ?? false,
      isNewArrival: item.flags.newArrival ?? false,
      isPopular: item.flags.popular ?? false,
      sortOrder: item.sortOrder,
    };
    const existing = await db.product.findUnique({ where: { slug: item.slug }, include: { images: true } });
    if (!existing) {
      await db.product.create({
        data: {
          ...data,
          slug: item.slug,
          images: { create: item.images.map((url, i) => ({ url, sortOrder: i })) },
        },
      });
    }
  }
  console.log(`Products seeded (demo products — replace from admin panel)`);
}

async function seedBanners() {
  const count = await db.banner.count();
  if (count > 0) return;
  await db.banner.createMany({
    data: [
      {
        title: "پرفروش‌ترین لوازم خانگی سال",
        subtitle: "انتخاب بی‌نظیر بلو هوم",
        description: "از یخچال و ماشین لباسشویی تا کولر گازی؛ همه با استعلام قیمت تلفنی",
        imageUrl: `${S}/banner1-v2.jpg`,
        mobileImageUrl: `${S}/banner1-v2.jpg`,
        linkUrl: "/products",
        buttonText: "مشاهده محصولات",
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "پیشنهادهای ویژه این هفته",
        subtitle: "فرصت‌های محدود خرید",
        description: "منتخبی از کالاهای تخفیف‌دار و پرطرفدار فروشگاه",
        imageUrl: `${S}/banner2-v2.jpg`,
        mobileImageUrl: `${S}/banner2-v2.jpg`,
        linkUrl: "/offers",
        buttonText: "مشاهده پیشنهادها",
        sortOrder: 1,
        isActive: true,
      },
      {
        title: "جدیدترین کالاهای الکترونیک",
        subtitle: "به‌روزترین محصولات بازار",
        description: "اولین نفری باشید جدیدترین‌ها را تجربه می‌کنید",
        imageUrl: `${S}/banner3-v2.jpg`,
        mobileImageUrl: `${S}/banner3-v2.jpg`,
        linkUrl: "/new-arrivals",
        buttonText: "مشاهده محصولات جدید",
        sortOrder: 2,
        isActive: true,
      },
    ],
  });
  console.log("Banners seeded");
}

async function seedStories() {
  const count = await db.story.count();
  if (count > 0) return;
  await db.story.createMany({
    data: [
      { title: "پذیرایی از مشتریان", mediaUrl: `${S}/store-story-v2.jpg`, mediaType: "IMAGE", coverImage: `${S}/store-story-v2.jpg`, sortOrder: 0, isActive: true },
      { title: "آشپزخانه رویایی شما", mediaUrl: `${S}/kitchen-story-v2.jpg`, mediaType: "IMAGE", coverImage: `${S}/kitchen-story-v2.jpg`, sortOrder: 1, isActive: true },
      { title: "نمایشگاه بلو هوم", mediaUrl: `${S}/banner1-v2.jpg`, mediaType: "IMAGE", coverImage: `${S}/banner1-v2.jpg`, sortOrder: 2, isActive: true },
      {
        title: "تور مجازی فروشگاه (نمونه)",
        mediaUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        mediaType: "VIDEO",
        coverImage: `${S}/banner3-v2.jpg`,
        sortOrder: 3,
        isActive: true,
      },
    ],
  });
  console.log("Stories seeded");
}

async function seedVideos() {
  const count = await db.video.count();
  if (count > 0) return;
  await db.video.createMany({
    data: [
      {
        title: "معرفی فروشگاه بلو هوم (ویدیوی نمونه)",
        description: "این ویدیوی نمونه از پنل مدیریت قابل جایگزینی با ویدیوی واقعی فروشگاه است.",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        thumbnailUrl: `${S}/store-story-v2.jpg`,
        sortOrder: 0,
        isActive: true,
      },
      {
        title: "راهنمای انتخاب یخچال (ویدیوی نمونه)",
        description: "نکات کلیدی انتخاب یخچال؛ جایگزین شود با ویدیوی واقعی فروشگاه.",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
        thumbnailUrl: `${S}/fridge.jpg`,
        sortOrder: 1,
        isActive: true,
      },
      {
        title: "مراقبت از ماشین لباسشویی (ویدیوی نمونه)",
        description: "نکات ساده برای عمر بیشتر لباسشویی؛ جایگزین شود با ویدیوی واقعی.",
        videoUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        thumbnailUrl: `${S}/washer.jpg`,
        sortOrder: 2,
        isActive: true,
      },
    ],
  });
  console.log("Videos seeded (sample videos — replace from admin panel)");
}

async function main() {
  await seedAdmin();
  await seedDemoCustomer();
  await seedSettings();
  await seedBuyingGuides();
  await seedCategories();
  await seedBrands();
  await seedProducts();
  await seedCatalog(); // expands the base catalog (leaf categories, brands, demo products)
  await seedBanners();
  await seedStories();
  await seedVideos();
  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
