import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { getSiteUrl } from "@/lib/site-url";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  applicationName: "فروشگاه مارشال",
  title: {
    default: "مارشال | خرید لوازم خانگی و لوازم الکترونیکی",
    template: "%s | فروشگاه مارشال",
  },
  description:
    "در فروشگاه مارشال انواع لوازم خانگی و کالاهای الکترونیکی را بررسی و مقایسه کنید؛ راهنمای خرید تخصصی بخوانید و برای اطلاع از قیمت و موجودی با فروشگاه تماس بگیرید.",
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
      "بررسی محصولات، مقایسه کالاها و مطالعه راهنمای خرید لوازم خانگی و الکترونیکی؛ استعلام قیمت و موجودی از فروشگاه مارشال.",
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
        {children}
        <Toaster />
      </body>
    </html>
  );
}
