import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { FloatingContact } from "@/components/site/floating-contact";
import { PromoBar } from "@/components/site/promo-bar";
import { BrandLoadingGate } from "@/components/site/brand-loading-gate";

export const dynamic = "force-dynamic";

/** Public storefront layout. The loading gate remains mounted during client navigation. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <BrandLoadingGate />
      <PromoBar />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <FloatingContact />
    </div>
  );
}
