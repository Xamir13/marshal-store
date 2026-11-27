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
      name: "فروشگاه مارشال",
      url: siteUrl,
      description:
        "فروشگاه آنلاین مارشال؛ معرفی و بررسی لوازم خانگی و کالاهای الکترونیکی همراه با امکان استعلام قیمت و موجودی.",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/brand/icon-192.png`,
        width: 192,
        height: 192,
      },
      image: `${siteUrl}/brand/marshal-og.png`,
      inLanguage: "fa-IR",
    }
  : null;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  applicationName: "فروشگاه مارشال",
  creator: "فروشگاه مارشال",
  publisher: "فروشگاه مارشال",
  title: {
    default: "مارشال | خرید لوازم خانگی و لوازم الکترونیکی",
    template: "%s | فروشگاه مارشال",
  },
  description:
    "مارشال؛ بررسی و مقایسه لوازم خانگی و الکترونیکی، مطالعه راهنمای خرید و استعلام قیمت و موجودی با تماس با فروشگاه.",
  keywords: [
    "فروشگاه مارشال",
    "مارشال",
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
    siteName: "فروشگاه مارشال",
    title: "مارشال | فروشگاه لوازم خانگی و لوازم الکترونیکی",
    description:
      "محصولات لوازم خانگی و الکترونیکی، راهنمای خرید و استعلام قیمت و موجودی از فروشگاه مارشال.",
    images: [
      {
        url: "/brand/marshal-og.png",
        width: 1200,
        height: 630,
        alt: "فروشگاه مارشال؛ لوازم خانگی و الکترونیکی",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "مارشال | فروشگاه لوازم خانگی و لوازم الکترونیکی",
    description:
      "بررسی محصولات و راهنمای خرید لوازم خانگی؛ استعلام قیمت و موجودی از فروشگاه مارشال.",
    images: ["/brand/marshal-og.png"],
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
      { url: "/brand/icon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/brand/icon-96.png", type: "image/png", sizes: "96x96" },
      { url: "/brand/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/brand/apple-touch-icon.png", sizes: "180x180" }],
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
