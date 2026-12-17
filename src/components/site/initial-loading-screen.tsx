"use client";

import { useEffect, useState } from "react";

export function InitialLoadingScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timeout = window.setTimeout(
      () => setVisible(false),
      reducedMotion ? 550 : 4250
    );
    return () => window.clearTimeout(timeout);
  }, []);

  if (!visible) return null;

  return (
    <div
      className="blue-home-loader-screen"
      role="status"
      aria-label="در حال آماده‌سازی فروشگاه بلو هوم"
    >
      <div className="blue-home-loader-mark" aria-hidden="true">
        <svg viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <mask id="blue-home-loader-house-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
              <rect width="512" height="512" fill="black" />
              <path
                d="M40 275 L263 114 L489 274"
                fill="none"
                stroke="white"
                strokeWidth="35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M66 260 V360 M434 259 V360" fill="none" stroke="white" strokeWidth="21" strokeLinecap="round" />
              <rect x="382" y="137" width="54" height="101" rx="8" fill="white" />
            </mask>
            <clipPath id="blue-home-loader-fridge-clip">
              <rect x="108" y="230" width="104" height="122" />
            </clipPath>
            <clipPath id="blue-home-loader-washer-clip">
              <rect x="210" y="258" width="100" height="95" />
            </clipPath>
            <clipPath id="blue-home-loader-tv-clip">
              <path d="M306 269 H420 V345 L395 347 L393 357 L368 361 L344 357 L342 347 H306 Z" />
            </clipPath>
            <mask id="blue-home-loader-underline-mask" maskUnits="userSpaceOnUse" x="0" y="330" width="512" height="100">
              <rect x="0" y="330" width="512" height="100" fill="black" />
              <path
                d="M12 394 C75 356 120 344 173 351 C234 360 285 383 371 391 C423 396 463 378 501 347 L493 372 C468 397 440 408 407 411 C347 415 298 402 230 383 C158 363 104 360 69 376 C42 388 27 401 17 406 Z"
                fill="white"
              />
            </mask>
          </defs>
          <image href="/brand/blue-home-favicon.svg" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid meet" mask="url(#blue-home-loader-house-mask)" className="blue-home-loader-house" />
          <image href="/brand/blue-home-favicon.svg" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid meet" clipPath="url(#blue-home-loader-fridge-clip)" className="blue-home-loader-fridge" />
          <image href="/brand/blue-home-favicon.svg" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid meet" clipPath="url(#blue-home-loader-washer-clip)" className="blue-home-loader-washer" />
          <image href="/brand/blue-home-favicon.svg" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid meet" clipPath="url(#blue-home-loader-tv-clip)" className="blue-home-loader-tv" />
          <image href="/brand/blue-home-favicon.svg" x="0" y="0" width="512" height="512" preserveAspectRatio="xMidYMid meet" mask="url(#blue-home-loader-underline-mask)" className="blue-home-loader-underline" />
        </svg>
        <span className="sr-only">BLUE HOME</span>
      </div>
    </div>
  );
}
