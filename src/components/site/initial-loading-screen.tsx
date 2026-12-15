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
            viewBox="0 0 1345 547"
            aria-hidden="true"
          >
            <path
              className="marshall-dual-ring__letter"
              d="M 206 1 L 207 401 L 322 344 L 407 309 L 409 157 L 514 267 L 672 216 L 468 0 Z M 1119 176 L 1016 196 L 918 221 L 918 480 L 1120 480 Z M 1120 1 L 886 1 L 701 207 L 828 174 L 947 149 L 1058 134 L 1120 130 Z M 408 402 L 406 401 L 372 416 L 316 436 L 261 451 L 208 462 L 207 480 L 408 480 Z"
              fillRule="nonzero"
            />
            <path
              className="marshall-dual-ring__swoosh"
              d="M 1342 149 L 1280 141 L 1200 137 L 1115 139 L 1054 144 L 942 160 L 866 175 L 782 195 L 675 225 L 565 260 L 470 294 L 356 340 L 291 370 L 209 411 L 106 470 L 37 516 L 2 544 L 69 507 L 122 485 L 167 471 L 294 441 L 342 426 L 632 305 L 750 262 L 859 227 L 988 192 L 1133 163 L 1242 150 Z"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
