
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BrandLoadingScreen } from "@/components/site/brand-loading-screen";

const MINIMUM_LOADING_TIME = 6300;

function TimedBrandLoadingScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setVisible(false);
    }, MINIMUM_LOADING_TIME);

    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!visible) return null;

  return (
    <div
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

export function BrandLoadingGate() {
  const pathname = usePathname();

  return <TimedBrandLoadingScreen key={pathname || "/"} />;
}
