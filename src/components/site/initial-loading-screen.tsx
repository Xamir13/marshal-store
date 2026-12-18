"use client";

import { useEffect, useState } from "react";

export function InitialLoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let removeTimer: ReturnType<typeof setTimeout> | undefined;

    const beginExit = () => {
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      window.removeEventListener("load", beginExit);

      // Keep the mobile-style indicator visible briefly after the page is ready.
      hideTimer = window.setTimeout(() => {
        setLeaving(true);
        removeTimer = window.setTimeout(() => setVisible(false), 240);
      }, 850);
    };

    fallbackTimer = window.setTimeout(beginExit, 2200);

    if (document.readyState === "complete") {
      beginExit();
    } else {
      window.addEventListener("load", beginExit, { once: true });
    }

    return () => {
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      if (removeTimer) window.clearTimeout(removeTimer);
      window.removeEventListener("load", beginExit);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`blue-home-loader-screen${leaving ? " is-leaving" : ""}`}
      role="status"
      aria-label="در حال بارگذاری فروشگاه بلو هوم"
    >
      <div className="blue-home-loader-content" aria-hidden="true">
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
