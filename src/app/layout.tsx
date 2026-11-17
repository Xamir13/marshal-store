import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "مارشال | فروشگاه لوازم خانگی و الکترونیک",
    template: "%s | فروشگاه مارشال",
  },
  description:
    "فروشگاه مارشال؛ مرجع خرید لوازم خانگی و الکترونیک با راهنمای خرید تخصصی، استعلام قیمت تلفنی و پشتیبانی حرفه‌ای.",
  keywords: [
    "مارشال",
    "لوازم خانگی",
    "کالای الکترونیک",
    "خرید لوازم خانگی",
    "فروشگاه مارشال",
  ],
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: appUrl,
    siteName: "فروشگاه مارشال",
    title: "مارشال | فروشگاه لوازم خانگی و الکترونیک",
    description:
      "مرجع خرید لوازم خانگی و الکترونیک با استعلام قیمت تلفنی و پشتیبانی حرفه‌ای.",
    images: [{ url: "/brand/marshal-og.png", width: 1200, height: 630, alt: "فروشگاه مارشال" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "مارشال | فروشگاه لوازم خانگی و الکترونیک",
    images: ["/brand/marshal-og.png"],
  },
  robots: { index: true, follow: true },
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
