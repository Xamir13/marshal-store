import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { PromoBar } from "@/components/site/promo-bar";
import { InitialLoadingScreen } from "@/components/site/initial-loading-screen";

export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <InitialLoadingScreen />
      <div className="flex min-h-dvh flex-col">
        <PromoBar />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <FloatingContact />
      </div>
    </>
  );
}
