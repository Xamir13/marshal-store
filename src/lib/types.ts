/** Shared client/server types for the BLUE HOME storefront. */

export interface ProductFlags {
  isFeatured: boolean;
  isBestSeller: boolean;
  isDailyDeal: boolean;
  isSpecialOffer: boolean;
  isNewArrival: boolean;
  isPopular: boolean;
}

/** The serialized shape consumed by <ProductCard /> and listings. */
export interface ProductCardData {
  id: string;
  slug: string;
  title: string;
  shortDescription: string | null;
  mainImage: string | null;
  availability: string; // IN_STOCK | OUT_OF_STOCK | CALL
  discountLabel: string | null;
  brandTitle: string | null;
  brandSlug: string | null;
  categoryTitle: string | null;
  categorySlug: string | null;
  flags: ProductFlags;
}

export interface SpecRow {
  key: string;
  value: string;
}

export interface ProductDetailData extends ProductCardData {
  description: string | null;
  specs: SpecRow[];
  features: string[];
  images: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  brandId: string | null;
  categoryId: string | null;
}

export interface HeaderUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
}

export interface QuickLink {
  title: string;
  href: string;
  icon?: string;
}

export interface SiteSettingsData {
  aboutUs: string | null;
  contactPhone: string | null;
  address: string | null;
  email: string | null;
  footerText: string | null;
  quickLinks: QuickLink[];
}

export interface SocialLinkData {
  id: string;
  platform: string;
  url: string;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface StoryData {
  id: string;
  title: string;
  mediaUrl: string;
  mediaType: "IMAGE" | "VIDEO";
  coverImage: string | null;
}

export interface BannerData {
  id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  buttonText: string | null;
}

export interface VideoData {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
}

export interface CategoryCardData {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  image: string | null;
  productCount: number;
}

export interface BrandCardData {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  logo: string | null;
  productCount: number;
}

/** Availability labels (Persian) + tailwind classes. */
export const AVAILABILITY: Record<
  string,
  { label: string; className: string }
> = {
  IN_STOCK: { label: "موجود در فروشگاه", className: "text-emerald-600" },
  OUT_OF_STOCK: { label: "ناموجود", className: "text-muted-foreground" },
  CALL: { label: "نیازمند استعلام تلفنی", className: "text-brand-blue" },
};

export const REQUEST_STATUS: Record<string, { label: string; className: string }> = {
  NEW: { label: "جدید", className: "bg-brand-blue-soft text-accent-foreground" },
  IN_PROGRESS: { label: "در حال بررسی", className: "bg-amber-50 text-amber-700" },
  ANSWERED: { label: "پاسخ داده شده", className: "bg-emerald-50 text-emerald-700" },
  CLOSED: { label: "بسته شده", className: "bg-muted text-muted-foreground" },
};

export const PAGE_SIZE = 12;
