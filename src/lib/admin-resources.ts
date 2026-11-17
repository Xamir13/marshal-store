import "server-only";
import { z } from "zod";

/** Convert empty strings to null so optional columns stay clean. */
const optString = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().max(max).nullable().optional()
  );

const idRef = z.preprocess(
  (v) => (typeof v === "string" && v.trim() === "" ? null : v),
  z.string().trim().max(80).nullable().optional()
);

const boolField = (def: boolean) => z.boolean().default(def);
const intField = z.coerce.number().int().min(0).max(9999).default(0);

const titleField = (max = 150) =>
  z.string().trim().min(2, "عنوان باید حداقل ۲ حرف باشد").max(max);

export const productSchema = z.object({
  title: titleField(),
  slug: optString(150),
  shortDescription: optString(300),
  description: optString(20000),
  mainImage: optString(600),
  originalImage: optString(600),
  bgRemoved: boolField(false),
  brandId: idRef,
  categoryId: idRef,
  specs: optString(10000), // JSON [{key,value}]
  features: optString(10000), // JSON [string]
  availability: z.enum(["IN_STOCK", "OUT_OF_STOCK", "CALL"]).default("IN_STOCK"),
  discountLabel: optString(80),
  isActive: boolField(true),
  isFeatured: boolField(false),
  isBestSeller: boolField(false),
  isDailyDeal: boolField(false),
  isSpecialOffer: boolField(false),
  isNewArrival: boolField(false),
  isPopular: boolField(false),
  sortOrder: intField,
  images: z.array(z.string().trim().max(600)).max(20).optional(),
});

export const categorySchema = z.object({
  title: titleField(),
  slug: optString(150),
  description: optString(1000),
  image: optString(600),
  icon: optString(80),
  parentId: idRef,
  isActive: boolField(true),
  sortOrder: intField,
});

export const brandSchema = z.object({
  title: titleField(),
  slug: optString(150),
  description: optString(1000),
  logo: optString(600),
  isActive: boolField(true),
  sortOrder: intField,
});

export const bannerSchema = z.object({
  title: titleField(),
  subtitle: optString(200),
  description: optString(500),
  imageUrl: z.string().trim().min(1, "تصویر بنر دسکتاپ الزامی است").max(600),
  mobileImageUrl: optString(600),
  linkUrl: optString(600),
  buttonText: optString(80),
  sortOrder: intField,
  isActive: boolField(true),
});

export const storySchema = z.object({
  title: titleField(120),
  mediaUrl: z.string().trim().min(1, "رسانه استوری الزامی است").max(600),
  mediaType: z.enum(["IMAGE", "VIDEO"]).default("IMAGE"),
  coverImage: optString(600),
  sortOrder: intField,
  isActive: boolField(true),
  expiresAt: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.coerce.date().nullable().optional()
  ),
});

export const videoSchema = z.object({
  title: titleField(),
  description: optString(1000),
  videoUrl: z.string().trim().min(1, "آدرس ویدیو الزامی است").max(600),
  thumbnailUrl: optString(600),
  sortOrder: intField,
  isActive: boolField(true),
});

export const buyingGuideSchema = z.object({
  title: titleField(200),
  slug: optString(200),
  excerpt: optString(500),
  content: z.string().trim().min(20, "متن راهنما باید حداقل ۲۰ حرف باشد").max(60000),
  category: optString(100),
  keywords: optString(500),
  coverImage: optString(600),
  readingMinutes: intField,
  isFeatured: boolField(false),
  sortOrder: intField,
  isActive: boolField(true),
  publishedAt: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.coerce.date().nullable().optional()
  ),
});

export const announcementSchema = z.object({
  text: z.string().trim().min(2, "متن اطلاعیه باید حداقل ۲ حرف باشد").max(300),
  shortText: optString(160),
  linkUrl: optString(600),
  sortOrder: intField,
  isActive: boolField(true),
  startsAt: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.coerce.date().nullable().optional()
  ),
  endsAt: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.coerce.date().nullable().optional()
  ),
});

export interface ResourceConfig {
  model: "product" | "category" | "brand" | "banner" | "story" | "video" | "buyingGuide" | "announcement";
  label: string;
  createSchema: z.ZodType;
  updateSchema: z.ZodType;
  searchFields: string[];
  include?: Record<string, boolean>;
}

export const ADMIN_RESOURCES: Record<string, ResourceConfig> = {
  products: {
    model: "product",
    label: "محصول",
    createSchema: productSchema,
    updateSchema: productSchema.partial(),
    searchFields: ["title", "shortDescription"],
    include: { brand: true, category: true },
  },
  categories: {
    model: "category",
    label: "دسته‌بندی",
    createSchema: categorySchema,
    updateSchema: categorySchema.partial(),
    searchFields: ["title"],
  },
  brands: {
    model: "brand",
    label: "برند",
    createSchema: brandSchema,
    updateSchema: brandSchema.partial(),
    searchFields: ["title"],
  },
  banners: {
    model: "banner",
    label: "بنر",
    createSchema: bannerSchema,
    updateSchema: bannerSchema.partial(),
    searchFields: ["title"],
  },
  stories: {
    model: "story",
    label: "استوری",
    createSchema: storySchema,
    updateSchema: storySchema.partial(),
    searchFields: ["title"],
  },
  videos: {
    model: "video",
    label: "ویدیو",
    createSchema: videoSchema,
    updateSchema: videoSchema.partial(),
    searchFields: ["title"],
  },
  "buying-guides": {
    model: "buyingGuide",
    label: "راهنمای خرید",
    createSchema: buyingGuideSchema,
    updateSchema: buyingGuideSchema.partial(),
    searchFields: ["title", "category", "keywords"],
  },
  announcements: {
    model: "announcement",
    label: "اطلاعیه تبلیغاتی",
    createSchema: announcementSchema,
    updateSchema: announcementSchema.partial(),
    searchFields: ["text"],
  },
};
