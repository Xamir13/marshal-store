"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function InitialLoadingScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let finishTimer: ReturnType<typeof setTimeout> | null = null;
    const fallbackTimer = window.setTimeout(() => setVisible(false), 2200);

    const finish = () => {
      window.clearTimeout(fallbackTimer);
      finishTimer = window.setTimeout(() => setVisible(false), 1450);
    };

    if (document.readyState === "complete") {
      finish();
    } else {
      window.addEventListener("load", finish, { once: true });
    }

    return () => {
      window.clearTimeout(fallbackTimer);
      if (finishTimer) window.clearTimeout(finishTimer);
      window.removeEventListener("load", finish);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="blue-home-loader-screen"
      role="status"
      aria-label="در حال بارگذاری فروشگاه بلو هوم"
    >
      <div className="blue-home-loader-content" aria-hidden="true">
        <Image
          src="/brand/blue-home-logo.svg"
          alt=""
          width={512}
          height={352}
          priority
          unoptimized
          className="blue-home-loader-image"
        />
        <div className="fx-bt">
          <span />
          <span />
          <span />
        </div>
      </div>
      <span className="sr-only">در حال بارگذاری...</span>
    </div>
  );
}
