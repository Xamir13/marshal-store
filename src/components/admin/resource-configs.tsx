"use client";

import type { ResourceManagerProps } from "@/components/admin/resource-manager";

/**
 * Field/column configuration for every generic admin resource.
 * Consumed by the six thin resource pages rendering <ResourceManager />.
 */

function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return (parsed ?? fallback) as T;
  } catch {
    return fallback;
  }
}

/* --------------------------------- products -------------------------------- */

export const PRODUCTS_CONFIG: ResourceManagerProps = {
  resource: "products",
  title: "مدیریت محصولات",
  subtitle:
    "محصولات فروشگاه را از همین بخش مدیریت کنید؛ مشخصات فنی، ویژگی‌ها، گالری تصاویر و بخش‌های ویژه هر محصول (منتخب، پرفروش، شگفت‌انگیز و...) در این فرم ثبت می‌شود.",
  singular: "محصول",
  columns: [
    { name: "mainImage", label: "تصویر", type: "product-image" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "brand?.title", label: "برند", type: "text" },
    { name: "category?.title", label: "دسته‌بندی", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
    { name: "isSpecialOffer", label: "ویژه", type: "badge" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان محصول",
      type: "text",
      required: true,
      placeholder: "مثلاً یخچال دوفصل ۲۰ فوت",
    },
    {
      name: "slug",
      label: "نامک (Slug)",
      type: "text",
      hint: "خالی بگذارید تا خودکار از روی عنوان ساخته شود",
    },
    {
      name: "categoryId",
      label: "دسته‌بندی",
      type: "select",
      dynamicOptions: "categories",
    },
    {
      name: "brandId",
      label: "برند",
      type: "select",
      dynamicOptions: "brands",
    },
    {
      name: "shortDescription",
      label: "توضیح کوتاه",
      type: "text",
      placeholder: "یک یا دو خط معرفی محصول",
      hint: "در کارت محصول و نتایج جستجو نمایش داده می‌شود",
    },
    {
      name: "discountLabel",
      label: "برچسب تخفیف",
      type: "text",
      placeholder: "مثلاً تخفیف ویژه نوروز",
    },
    {
      name: "availability",
      label: "وضعیت موجودی",
      type: "select",
      options: [
        { value: "IN_STOCK", label: "موجود" },
        { value: "OUT_OF_STOCK", label: "ناموجود" },
        { value: "CALL", label: "استعلام تلفنی" },
      ],
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای لیست نمایش داده می‌شود",
    },
    {
      name: "mainImage",
      label: "تصویر اصلی",
      type: "product-image",
    },
    {
      name: "images",
      label: "گالری تصاویر",
      type: "images",
      hint: "تصویر اول در صورت خالی بودن تصویر اصلی، به‌عنوان تصویر اصلی ثبت می‌شود",
    },
    {
      name: "description",
      label: "توضیحات کامل",
      type: "textarea",
      placeholder: "توضیحات کامل محصول برای صفحه اختصاصی آن",
    },
    {
      name: "specs",
      label: "مشخصات فنی",
      type: "specs",
      hint: "مثلاً «توان مصرفی: ۲۰۰ وات»؛ ردیف‌های خالی هنگام ذخیره حذف می‌شوند",
    },
    {
      name: "features",
      label: "ویژگی‌ها",
      type: "features",
      hint: "فهرست نکات کلیدی محصول که در صفحه محصول نمایش داده می‌شود",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "محصول فعال در فروشگاه نمایش داده می‌شود",
    },
    {
      name: "isFeatured",
      label: "محصول منتخب",
      type: "switch",
    },
    {
      name: "isBestSeller",
      label: "پرفروش",
      type: "switch",
    },
    {
      name: "isDailyDeal",
      label: "پیشنهاد شگفت‌انگیز",
      type: "switch",
    },
    {
      name: "isSpecialOffer",
      label: "پیشنهاد ویژه",
      type: "switch",
    },
    {
      name: "isNewArrival",
      label: "جدید",
      type: "switch",
    },
    {
      name: "isPopular",
      label: "محبوب",
      type: "switch",
    },
  ],
  defaults: {
    title: "",
    slug: "",
    categoryId: "",
    brandId: "",
    shortDescription: "",
    description: "",
    mainImage: null,
    originalImage: null,
    bgRemoved: false,
    images: [],
    availability: "IN_STOCK",
    discountLabel: "",
    specs: [],
    features: [],
    sortOrder: 0,
    isActive: true,
    isFeatured: false,
    isBestSeller: false,
    isDailyDeal: false,
    isSpecialOffer: false,
    isNewArrival: false,
    isPopular: false,
  },
  transformSave: (data) => {
    const specsRaw = Array.isArray(data.specs) ? (data.specs as any[]) : [];
    const specs = specsRaw
      .map((row) => ({ key: String(row?.key ?? "").trim(), value: String(row?.value ?? "").trim() }))
      .filter((row) => row.key && row.value);

    const features = (Array.isArray(data.features) ? (data.features as any[]) : [])
      .map((item) => String(item ?? "").trim())
      .filter(Boolean);

    const payload: Record<string, any> = { ...data };
    payload.specs = specs.length > 0 ? JSON.stringify(specs) : null;
    payload.features = features.length > 0 ? JSON.stringify(features) : null;
    payload.originalImage = typeof data.originalImage === "string" && data.originalImage.trim() ? data.originalImage : null;
    payload.bgRemoved = Boolean(data.bgRemoved);

    // Gallery: send only when editing a product whose gallery was actually
    // loaded, or when the admin added images in this dialog — otherwise the
    // server would wipe the existing gallery with an empty array.
    const hasGallery = data._hasGallery === true;
    const images = (Array.isArray(data.images) ? (data.images as any[]) : []).filter(
      (url) => typeof url === "string" && url.trim()
    );
    if (!hasGallery && images.length === 0) {
      delete payload.images;
    } else {
      payload.images = images;
    }
    delete payload._hasGallery;

    if (typeof payload.sortOrder === "string") {
      const parsed = parseInt(payload.sortOrder, 10);
      payload.sortOrder = Number.isNaN(parsed) ? 0 : parsed;
    }
    return payload;
  },
  transformLoad: (item) => {
    const specs = parseJsonSafe<{ key: string; value: string }[]>(item.specs, []).map((row) => ({
      key: String(row?.key ?? ""),
      value: String(row?.value ?? ""),
    }));
    const features = parseJsonSafe<any[]>(item.features, []).map((f) => String(f ?? ""));
    const gallery = Array.isArray(item.images)
      ? item.images
          .map((img: any) => (typeof img === "string" ? img : (img?.url ?? "")))
          .filter((url: string) => Boolean(url))
      : [];

    return {
      title: item.title ?? "",
      slug: item.slug ?? "",
      categoryId: item.categoryId ?? "",
      brandId: item.brandId ?? "",
      shortDescription: item.shortDescription ?? "",
      description: item.description ?? "",
      mainImage: item.mainImage ?? null,
      originalImage: item.originalImage ?? null,
      bgRemoved: Boolean(item.bgRemoved),
      images: gallery,
      _hasGallery: Array.isArray(item.images),
      availability: item.availability ?? "IN_STOCK",
      discountLabel: item.discountLabel ?? "",
      specs,
      features,
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
      isActive: item.isActive ?? true,
      isFeatured: Boolean(item.isFeatured),
      isBestSeller: Boolean(item.isBestSeller),
      isDailyDeal: Boolean(item.isDailyDeal),
      isSpecialOffer: Boolean(item.isSpecialOffer),
      isNewArrival: Boolean(item.isNewArrival),
      isPopular: Boolean(item.isPopular),
    };
  },
};

/* -------------------------------- categories ------------------------------- */

export const CATEGORIES_CONFIG: ResourceManagerProps = {
  resource: "categories",
  title: "مدیریت دسته‌بندی‌ها",
  subtitle:
    "دسته‌بندی‌های فروشگاه را به‌صورت درختی مدیریت کنید؛ هر دسته می‌تواند والد داشته باشد (گروه اصلی) یا فرزند یک گروه باشد. آیکون لوسید هر دسته در صفحات سایت با رنگ‌های متناوب آبی/قرمز نمایش داده می‌شود و ترتیب نمایش با دکمه‌های بالا/پایین یا فیلد «ترتیب نمایش» تغییر می‌کند.",
  singular: "دسته‌بندی",
  reorderable: true,
  columns: [
    { name: "image", label: "تصویر", type: "image" },
    { name: "icon", label: "آیکون", type: "icon" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "sortOrder", label: "ترتیب", type: "number" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان دسته‌بندی",
      type: "text",
      required: true,
      placeholder: "مثلاً لوازم آشپزخانه",
    },
    {
      name: "slug",
      label: "نامک (Slug)",
      type: "text",
      hint: "خالی بگذارید تا خودکار از روی عنوان ساخته شود",
    },
    {
      name: "parentId",
      label: "دسته‌بندی والد",
      type: "select",
      dynamicOptions: "categories",
      excludeSelf: true,
      hint: "برای گروه‌های اصلی خالی بگذارید؛ زیردسته‌ها در صفحه گروه نمایش داده می‌شوند",
    },
    {
      name: "icon",
      label: "آیکون",
      type: "icon",
      hint: "آیکون دسته‌بندی را از فهرست انتخاب کنید (آیکون‌های لوسید)",
    },
    {
      name: "image",
      label: "تصویر دسته‌بندی",
      type: "image",
    },
    {
      name: "description",
      label: "توضیحات",
      type: "textarea",
      placeholder: "توضیح کوتاه برای نمایش در صفحه دسته‌بندی",
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای لیست نمایش داده می‌شود؛ در لیست بالا هم با دکمه‌های بالا/پایین قابل جابجایی است",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "دسته‌بندی فعال در سایت نمایش داده می‌شود",
    },
  ],
  defaults: {
    title: "",
    slug: "",
    parentId: "",
    description: "",
    image: null,
    icon: "",
    isActive: true,
    sortOrder: 0,
  },
};

/* ---------------------------------- brands --------------------------------- */

export const BRANDS_CONFIG: ResourceManagerProps = {
  resource: "brands",
  title: "مدیریت برندها",
  subtitle:
    "برندهای فروشگاه را مدیریت کنید؛ برندها در فیلتر محصولات، کارت محصول و صفحه برند استفاده می‌شوند.",
  singular: "برند",
  columns: [
    { name: "logo", label: "لوگو", type: "image" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "نام برند",
      type: "text",
      required: true,
      placeholder: "مثلاً سونی",
    },
    {
      name: "slug",
      label: "نامک (Slug)",
      type: "text",
      hint: "خالی بگذارید تا خودکار از روی عنوان ساخته شود",
    },
    {
      name: "logo",
      label: "لوگوی برند",
      type: "image",
    },
    {
      name: "description",
      label: "توضیحات",
      type: "textarea",
      placeholder: "توضیح کوتاه درباره برند",
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای لیست نمایش داده می‌شود",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "برند فعال در فیلترها و فرم‌های سایت نمایش داده می‌شود",
    },
  ],
  defaults: {
    title: "",
    slug: "",
    description: "",
    logo: null,
    isActive: true,
    sortOrder: 0,
  },
};

/* ---------------------------------- banners -------------------------------- */

export const BANNERS_CONFIG: ResourceManagerProps = {
  resource: "banners",
  title: "مدیریت بنرهای اسلایدر",
  subtitle:
    "بنرهای نمایش‌داده‌شده در اسلایدر صفحه اصلی؛ ترتیب نمایش با «ترتیب نمایش» و فعال‌سازی با کلید «فعال» کنترل می‌شود. برای نمایش بهینه روی موبایل، تصویر جداگانه موبایل را نیز بارگذاری کنید.",
  singular: "بنر",
  columns: [
    { name: "imageUrl", label: "تصویر", type: "image" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان بنر",
      type: "text",
      required: true,
      placeholder: "مثلاً حراج پاییزه",
    },
    {
      name: "subtitle",
      label: "زیرعنوان",
      type: "text",
      placeholder: "مثلاً تا ۴۰ درصد تخفیف لوازم خانگی",
    },
    {
      name: "imageUrl",
      label: "تصویر بنر (دسکتاپ)",
      type: "image",
      required: true,
    },
    {
      name: "mobileImageUrl",
      label: "تصویر بنر (موبایل)",
      type: "image",
      hint: "اختیاری؛ در صورت ثبت، روی دستگاه‌های موبایل نمایش داده می‌شود",
    },
    {
      name: "description",
      label: "توضیحات",
      type: "textarea",
      placeholder: "متن کوتاه بنر",
    },
    {
      name: "linkUrl",
      label: "لینک دکمه",
      type: "text",
      hint: "مثلاً /products",
    },
    {
      name: "buttonText",
      label: "متن دکمه",
      type: "text",
      placeholder: "مثلاً مشاهده محصولات",
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای اسلایدر نمایش داده می‌شود",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "بنر فعال در اسلایدر صفحه اصلی نمایش داده می‌شود",
    },
  ],
  defaults: {
    title: "",
    subtitle: "",
    description: "",
    imageUrl: "",
    mobileImageUrl: "",
    linkUrl: "",
    buttonText: "",
    sortOrder: 0,
    isActive: true,
  },
};

/* ---------------------------------- stories -------------------------------- */

export const STORIES_CONFIG: ResourceManagerProps = {
  resource: "stories",
  title: "مدیریت استوری‌ها",
  subtitle:
    "استوری‌های دایره‌ای بالای صفحه اصلی؛ هر استوری می‌تواند تصویر یا ویدیو باشد و در صورت ثبت «تاریخ انقضا» پس از آن تاریخ به‌صورت خودکار مخفی می‌شود.",
  singular: "استوری",
  columns: [
    { name: "coverImage", label: "کاور", type: "image" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان استوری",
      type: "text",
      required: true,
      placeholder: "مثلاً معرفی محصولات جدید",
    },
    {
      name: "mediaUrl",
      label: "رسانه استوری",
      type: "media",
      required: true,
      hint: "تصویر (تا ۵ مگابایت) یا ویدیو (تا ۶۰ مگابایت) بارگذاری کنید",
    },
    {
      name: "mediaType",
      label: "نوع رسانه",
      type: "select",
      options: [
        { value: "IMAGE", label: "تصویر" },
        { value: "VIDEO", label: "ویدیو" },
      ],
      hint: "نوع رسانه باید با فایل بارگذاری‌شده هماهنگ باشد",
    },
    {
      name: "coverImage",
      label: "تصویر کاور",
      type: "image",
      hint: "برای ویدیوها به‌عنوان کاور استوری",
    },
    {
      name: "expiresAt",
      label: "تاریخ انقضا",
      type: "date",
      hint: "اختیاری؛ پس از این تاریخ استوری نمایش داده نمی‌شود",
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای نوار استوری نمایش داده می‌شود",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "استوری فعال در صفحه اصلی نمایش داده می‌شود",
    },
  ],
  defaults: {
    title: "",
    mediaUrl: "",
    mediaType: "IMAGE",
    coverImage: null,
    expiresAt: "",
    sortOrder: 0,
    isActive: true,
  },
  transformSave: (data) => {
    const payload: Record<string, any> = { ...data };
    payload.expiresAt = data.expiresAt ? new Date(String(data.expiresAt)).toISOString() : null;
    return payload;
  },
  transformLoad: (item) => ({
    title: item.title ?? "",
    mediaUrl: item.mediaUrl ?? null,
    mediaType: item.mediaType ?? "IMAGE",
    coverImage: item.coverImage ?? null,
    expiresAt: item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 10) : "",
    sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
    isActive: item.isActive ?? true,
  }),
};

/* ---------------------------------- videos --------------------------------- */

export const VIDEOS_CONFIG: ResourceManagerProps = {
  resource: "videos",
  title: "مدیریت ویدیوها",
  subtitle:
    "ویدیوهای راهنمای خرید و معرفی محصول که در بخش گالری ویدیوی صفحه اصلی نمایش داده می‌شوند؛ تصویر بندانگشتی برای پیش‌نمایش ویدیو استفاده می‌شود.",
  singular: "ویدیو",
  columns: [
    { name: "thumbnailUrl", label: "پیش‌نمایش", type: "image" },
    { name: "title", label: "عنوان", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان ویدیو",
      type: "text",
      required: true,
      placeholder: "مثلاً راهنمای خرید جاروبرقی",
    },
    {
      name: "videoUrl",
      label: "فایل ویدیو",
      type: "video",
      required: true,
    },
    {
      name: "description",
      label: "توضیحات",
      type: "textarea",
      placeholder: "توضیح کوتاه درباره محتوای ویدیو",
    },
    {
      name: "thumbnailUrl",
      label: "تصویر بندانگشتی",
      type: "image",
      hint: "در صورت ثبت، به‌جای پیش‌نمایش ویدیو نمایش داده می‌شود",
    },
    {
      name: "sortOrder",
      label: "ترتیب نمایش",
      type: "number",
      hint: "عدد کوچک‌تر در ابتدای لیست نمایش داده می‌شود",
    },
    {
      name: "isActive",
      label: "فعال",
      type: "switch",
      hint: "ویدیوی فعال در صفحه اصلی نمایش داده می‌شود",
    },
  ],
  defaults: {
    title: "",
    videoUrl: "",
    description: "",
    thumbnailUrl: null,
    sortOrder: 0,
    isActive: true,
  },
};

/* ------------------------------- announcements ----------------------------- */

export const ANNOUNCEMENTS_CONFIG: ResourceManagerProps = {
  resource: "announcements",
  title: "مدیریت نوار تبلیغاتی",
  subtitle:
    "اطلاعیه‌های نوار بالای هدر سایت (تخفیف‌ها و پیشنهادهای ویژه)؛ چند اطلاعیه فعال به‌صورت چرخشی نمایش داده می‌شوند. برای هر اطلاعیه می‌توانید لینک مقصد، بازه نمایش (تاریخ شروع و پایان) و متن کوتاه مخصوص موبایل را تعیین کنید.",
  singular: "اطلاعیه",
  columns: [
    { name: "text", label: "متن اطلاعیه", type: "text" },
    { name: "isActive", label: "وضعیت", type: "switch" },
    { name: "sortOrder", label: "ترتیب", type: "number" },
  ],
  fields: [
    {
      name: "text",
      label: "متن اطلاعیه",
      type: "textarea",
      required: true,
      placeholder: "مثلاً تخفیف‌های ویژه تابستان روی لوازم خانگی آغاز شد",
      hint: "متن کامل اطلاعیه؛ روی صفحه‌های بزرگ نمایش داده می‌شود",
    },
    {
      name: "shortText",
      label: "متن کوتاه (موبایل)",
      type: "text",
      placeholder: "مثلاً تخفیف ویژه تابستانه",
      hint: "اختیاری؛ در صفحه‌های کوچک جای متن کامل نمایش داده می‌شود",
    },
    {
      name: "linkUrl",
      label: "لینک مقصد",
      type: "text",
      placeholder: "مثلاً /offers",
      hint: "اختیاری؛ با کلیک روی اطلاعیه باز می‌شود",
    },
    { name: "startsAt", label: "تاریخ شروع نمایش", type: "date", hint: "اختیاری" },
    { name: "endsAt", label: "تاریخ پایان نمایش", type: "date", hint: "اختیاری" },
    { name: "sortOrder", label: "ترتیب نمایش", type: "number" },
    { name: "isActive", label: "فعال", type: "switch" },
  ],
  defaults: {
    text: "",
    shortText: "",
    linkUrl: "",
    startsAt: "",
    endsAt: "",
    sortOrder: 0,
    isActive: true,
  },
  transformSave: (data) => {
    const payload: Record<string, any> = { ...data };
    payload.startsAt = data.startsAt
      ? new Date(`${String(data.startsAt)}T00:00:00`).toISOString()
      : null;
    payload.endsAt = data.endsAt
      ? new Date(`${String(data.endsAt)}T23:59:59`).toISOString()
      : null;
    return payload;
  },
  transformLoad: (item) => ({
    text: item.text ?? "",
    shortText: item.shortText ?? "",
    linkUrl: item.linkUrl ?? "",
    startsAt: item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 10) : "",
    endsAt: item.endsAt ? new Date(item.endsAt).toISOString().slice(0, 10) : "",
    sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : 0,
    isActive: item.isActive ?? true,
  }),
};

/* ------------------------------ buying guides ------------------------------ */

export const BUYING_GUIDES_CONFIG: ResourceManagerProps = {
  resource: "buying-guides",
  title: "مدیریت راهنماهای خرید",
  subtitle:
    "مقالات بخش «راهنمای خرید» سایت؛ شامل جستجو، فیلتر دسته‌بندی و مقاله‌های منتخب. راهنماهای غیرفعال در سایت نمایش داده نمی‌شوند.",
  singular: "راهنمای خرید",
  columns: [
    { name: "title", label: "عنوان", type: "text" },
    { name: "category", label: "دسته‌بندی", type: "text" },
    { name: "isFeatured", label: "منتخب", type: "badge" },
    { name: "isActive", label: "وضعیت", type: "switch" },
  ],
  fields: [
    {
      name: "title",
      label: "عنوان راهنما",
      type: "text",
      required: true,
      placeholder: "مثلاً راهنمای انتخاب کولر گازی اسپلیت",
    },
    {
      name: "slug",
      label: "نامک (اختیاری)",
      type: "text",
      hint: "در صورت خالی بودن به‌صورت خودکار از عنوان ساخته می‌شود",
    },
    {
      name: "excerpt",
      label: "خلاصه",
      type: "textarea",
      hint: "یک تا دو جمله معرفی که در کارت مقاله و توضیحات متا نمایش داده می‌شود",
    },
    {
      name: "content",
      label: "متن کامل راهنما",
      type: "textarea",
      required: true,
      hint: "متن مقاله؛ با خط خالی پاراگراف جدا کنید. خطوط شروع‌شده با ## به‌صورت تیتر نمایش داده می‌شوند",
    },
    {
      name: "category",
      label: "دسته‌بندی موضوعی",
      type: "select",
      options: [
        { value: "یخچال و فریزر", label: "یخچال و فریزر" },
        { value: "شست‌وشو و نظافت", label: "شست‌وشو و نظافت" },
        { value: "آشپزخانه", label: "آشپزخانه" },
        { value: "صوتی‌تصویری", label: "صوتی‌تصویری" },
        { value: "تهویه و سرمایش", label: "تهویه و سرمایش" },
        { value: "نظافت خانه", label: "نظافت خانه" },
        { value: "لوازم شخصی", label: "لوازم شخصی" },
        { value: "نکات عمومی خرید", label: "نکات عمومی خرید" },
      ],
    },
    {
      name: "keywords",
      label: "کلمات کلیدی",
      type: "text",
      hint: "با ویرگول جدا کنید؛ برای جستجوی داخلی و سئو",
    },
    {
      name: "coverImage",
      label: "تصویر کاور",
      type: "image",
      hint: "اختیاری؛ در صورت خالی بودن، کاور گرافیکی پیش‌فرض نمایش داده می‌شود",
    },
    {
      name: "readingMinutes",
      label: "زمان مطالعه (دقیقه)",
      type: "number",
    },
    { name: "isFeatured", label: "راهنمای منتخب", type: "switch" },
    { name: "sortOrder", label: "ترتیب نمایش", type: "number" },
    {
      name: "isActive",
      label: "منتشرشده",
      type: "switch",
      hint: "راهنماهای غیرفعال در سایت نمایش داده نمی‌شوند",
    },
  ],
  defaults: {
    title: "",
    slug: null,
    excerpt: null,
    content: "",
    category: null,
    keywords: null,
    coverImage: null,
    readingMinutes: 3,
    isFeatured: false,
    sortOrder: 0,
    isActive: true,
  },
};
