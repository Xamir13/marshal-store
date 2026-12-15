"use client";

import { useEffect, useState } from "react";

/**
 * First-visit loading overlay for the public storefront.
 * It remains visible for four seconds, then fades away without blocking
 * subsequent client-side navigation.
 */
export function InitialLoadingScreen() {
  const [mounted, setMounted] = useState(true);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const closeTimer = window.setTimeout(() => setClosing(true), 4000);
    const removeTimer = window.setTimeout(() => setMounted(false), 4450);

    return () => {
      window.clearTimeout(closeTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`marshall-initial-loader${closing ? " is-exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="در حال بارگذاری فروشگاه مارشال"
    >
      <div className="marshall-initial-loader__content">
        <div className="marshall-dual-ring" aria-hidden="true">
          <span className="marshall-dual-ring__arc marshall-dual-ring__arc--outer" />
          <span className="marshall-dual-ring__arc marshall-dual-ring__arc--inner" />
          <span className="marshall-dual-ring__glow" />
        </div>

        <div className="marshall-initial-loader__brand">مارشال</div>
        <p className="marshall-initial-loader__caption">
          در حال آماده‌سازی فروشگاه...
        </p>
      </div>
    </div>
  );
}
