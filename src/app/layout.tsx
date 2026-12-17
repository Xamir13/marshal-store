import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getSiteUrl } from "@/lib/site-url";
import { serializeJsonLd } from "@/lib/seo";

const siteUrl = getSiteUrl();

const organizationJsonLd = siteUrl
  ? {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "فروشگاه بلو هوم",
      url: siteUrl,
      description:
        "فروشگاه آنلاین بلو هوم؛ معرفی و بررسی لوازم خانگی و کالاهای الکترونیکی همراه با امکان استعلام قیمت و موجودی.",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/brand/icon-192.png`,
        width: 192,
        height: 192,
      },
      image: `${siteUrl}/brand/blue-home-logo.webp`,
      inLanguage: "fa-IR",
    }
  : null;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  applicationName: "فروشگاه بلو هوم",
  creator: "فروشگاه بلو هوم",
  publisher: "فروشگاه بلو هوم",
  title: {
    default: "بلو هوم | خرید لوازم خانگی و لوازم الکترونیکی",
    template: "%s | فروشگاه بلو هوم",
  },
  description:
    "بلو هوم؛ بررسی و مقایسه لوازم خانگی و الکترونیکی، مطالعه راهنمای خرید و استعلام قیمت و موجودی با تماس با فروشگاه.",
  keywords: [
    "فروشگاه بلو هوم",
    "بلو هوم",
    "لوازم خانگی",
    "خرید لوازم خانگی",
    "لوازم برقی",
    "لوازم آشپزخانه",
    "کالای الکترونیکی",
    "راهنمای خرید لوازم خانگی",
    "استعلام قیمت لوازم خانگی",
  ],
  openGraph: {
    type: "website",
    locale: "fa_IR",
    ...(siteUrl ? { url: siteUrl } : {}),
    siteName: "فروشگاه بلو هوم",
    title: "بلو هوم | فروشگاه لوازم خانگی و لوازم الکترونیکی",
    description:
      "محصولات لوازم خانگی و الکترونیکی، راهنمای خرید و استعلام قیمت و موجودی از فروشگاه بلو هوم.",
    images: [
      {
        url: "/brand/blue-home-logo.webp",
        width: 1529,
        height: 1029,
        alt: "فروشگاه بلو هوم؛ لوازم خانگی و الکترونیکی",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "بلو هوم | فروشگاه لوازم خانگی و لوازم الکترونیکی",
    description:
      "بررسی محصولات و راهنمای خرید لوازم خانگی؛ استعلام قیمت و موجودی از فروشگاه بلو هوم.",
    images: ["/brand/blue-home-logo.webp"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/brand/blue-home-logo.webp", type: "image/webp", sizes: "1529x1029" },
      { url: "/brand/blue-home-logo.webp", type: "image/webp", sizes: "1529x1029" },
      { url: "/brand/blue-home-logo.webp", type: "image/webp", sizes: "1529x1029" },
    ],
    apple: [{ url: "/brand/blue-home-logo.webp", sizes: "1529x1029" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1a56db",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="antialiased bg-background text-foreground">
        {organizationJsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd) }}
          />
        ) : null}
        {children}
        <Toaster />
      </body>
    </html>
  );
}
