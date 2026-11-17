"use client";

import { useEffect, useState } from "react";
import { BrandLoadingScreen } from "@/components/site/brand-loading-screen";

const MINIMUM_LOADING_TIME = 6000;

/**
 * This component lives in the persistent storefront layout.
 * It appears once per full document load, not on client-side route changes.
 */
export function BrandLoadingGate() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setVisible(false), MINIMUM_LOADING_TIME);
    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="در حال آماده‌سازی فروشگاه مارشال"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        width: "100vw",
        height: "100dvh",
      }}
    >
      <BrandLoadingScreen />
    </div>
  );
}
