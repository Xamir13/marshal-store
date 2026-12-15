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
            viewBox="0 0 68 37"
            aria-hidden="true"
          >
            <path
              className="marshall-dual-ring__letter"
              d="M12 7 L21 7 L32 17 L32 18 L25 20 L20 16 L19 17 L19 23 L14 26 L12 26 Z M39 16 L49 7 L59 7 L59 13 L46 14 L45 15 Z M50 20 L53 19 L59 19 L59 31 L58 32 L51 32 L50 31 Z"
            />
            <path
              className="marshall-dual-ring__swoosh"
              d="M8 32.5 C14 28.5 19 25.5 24 23.2 C29 20.9 31 20.5 34 20 C37 19.5 42.5 17 47 16.5 C52 16 60 14.8 67 15 L67 16 C62 16.1 56 16.7 52 17.2 C48 17.7 41 20 34 23 C27 26 22 30 17 31.7 C13 33.1 10 33.3 8 33.4 Z"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
