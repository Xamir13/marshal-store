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
          <svg
            className="marshall-dual-ring__mark"
            viewBox="0 0 68 36"
            role="img"
            aria-hidden="true"
          >
            <path
              className="marshall-dual-ring__letter"
              d="M5 32 V4 L34 25 L63 4 V32"
              pathLength="100"
            />
            <path
              className="marshall-dual-ring__swoosh"
              d="M6 31 C21 23 43 13 65 8"
              pathLength="100"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
