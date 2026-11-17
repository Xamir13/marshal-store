"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./brand-loading-screen.module.css";

const appliances = [
  { id: "fridge", label: "یخچال و فریزر" },
  { id: "washer", label: "ماشین لباس‌شویی" },
  { id: "microwave", label: "مایکروویو" },
  { id: "television", label: "تلویزیون" },
  { id: "air-conditioner", label: "کولر گازی" },
  { id: "fan", label: "پنکه" },
  { id: "vacuum", label: "جاروبرقی" },
  { id: "kettle", label: "لوازم آشپزخانه" },
] as const;

type ApplianceKind = (typeof appliances)[number]["id"];

function ApplianceIcon({ kind }: { kind: ApplianceKind }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.15,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (kind) {
    case "fridge":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <rect x="18" y="5.5" width="28" height="53" rx="5" />
          <path d="M18 29h28M24 15v7M24 36v8" />
          <path d="M23 58.5v2M41 58.5v2" />
        </svg>
      );
    case "washer":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <rect x="8" y="6" width="48" height="52" rx="6" />
          <path d="M9 17h46M16 12h.5M22 12h.5" />
          <circle cx="32" cy="37" r="13.5" />
          <path d="M22.5 39c3.5-7 12-9 18.5-3M24 48h16" />
        </svg>
      );
    case "microwave":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <rect x="5.5" y="15" width="53" height="35" rx="5" />
          <rect x="10" y="19.5" width="34" height="26" rx="2.5" />
          <path d="M49 23h5M49 29h5M49 36h5M49 42h5" />
          <path d="M15 54h34" />
        </svg>
      );
    case "television":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <rect x="5.5" y="11" width="53" height="37" rx="4.5" />
          <path d="m23 5 9 6 9-6M25 48l-3 9M39 48l3 9M19 57h26" />
          <path d="M11 17h42v25H11z" opacity=".45" />
        </svg>
      );
    case "air-conditioner":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <rect x="5" y="13" width="54" height="28" rx="6" />
          <path d="M11 22h42M13 33h38M18 35l3 3M28 35l3 3M38 35l3 3M48 35l3 3" />
          <path d="M19 47c-3 3-3 6 0 9M32 47c-3 3-3 6 0 9M45 47c-3 3-3 6 0 9" />
        </svg>
      );
    case "fan":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <circle cx="32" cy="25" r="4.5" />
          <circle cx="32" cy="25" r="21" />
          <path d="M32 20c-4-12-1-17 4-17 7 0 7 10 1 20M36 26c13-3 18 0 17 5-1 7-11 6-20 0M29 29c-7 11-13 12-16 8-4-6 4-12 16-16" />
          <path d="M32 46v11M23 59h18" />
        </svg>
      );
    case "vacuum":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <path d="m38 9 8 3-12 32-8-3z" />
          <path d="m34 43-8 9M25 52l-4 5M40 14l-9-4 3-6 10 4" />
          <path d="M27 43c-7-3-12-1-15 5l-3 6 13 5 5-7" />
          <path d="m45 12 7 3M12 54l-2 5h17" />
        </svg>
      );
    case "kettle":
      return (
        <svg viewBox="0 0 64 64" aria-hidden="true" {...common}>
          <path d="M17 25h30l-3 27a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5z" />
          <path d="M17 29 9 24l1-7 9 2M45 29c11-1 13 10 4 15M24 18c0-7 4-11 8-11s8 4 8 11M25 7h14M29 5h6" />
          <path d="M24 35h16" opacity=".55" />
        </svg>
      );
  }
}

export function BrandLoadingScreen() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeAppliance = appliances[activeIndex];
  const isBlue = activeIndex % 2 === 0;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % appliances.length);
    }, 760);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className={styles.screen} role="status" aria-live="polite" aria-label="در حال بارگذاری فروشگاه مارشال">
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.ambientBlue} />
        <span className={styles.ambientRed} />
        <span className={styles.grid} />
      </div>

      <div className={styles.content}>
        <div className={styles.eyebrow}>
          <span className={styles.eyebrowDot} />
          <span>MARSHAL</span>
          <span className={styles.eyebrowDivider}>/</span>
          <span>HOME APPLIANCES</span>
        </div>

        <div className={styles.logoWrap}>
          <Image
            src="/brand/marshal-logo.png"
            alt="لوگوی فروشگاه مارشال"
            width={256}
            height={94}
            priority
            unoptimized
            className={styles.logo}
          />
        </div>

        <div className={styles.visualStage} aria-hidden="true">
          <div className={`${styles.orbit} ${styles.orbitOne}`} />
          <div className={`${styles.orbit} ${styles.orbitTwo}`} />
          <span className={`${styles.orbitDot} ${styles.orbitDotBlue}`} />
          <span className={`${styles.orbitDot} ${styles.orbitDotRed}`} />
          <span className={styles.sparkleOne}>✦</span>
          <span className={styles.sparkleTwo}>✧</span>

          <div className={`${styles.iconAura} ${isBlue ? styles.auraBlue : styles.auraRed}`} />
          <div className={`${styles.iconCard} ${isBlue ? styles.cardBlue : styles.cardRed}`} key={activeAppliance.id}>
            <div className={styles.iconShine} />
            <ApplianceIcon kind={activeAppliance.id} />
          </div>

          <div className={styles.sideBadgeLeft}>
            <span className={styles.badgePulseBlue} />
            <span>کیفیت</span>
          </div>
          <div className={styles.sideBadgeRight}>
            <span className={styles.badgePulseRed} />
            <span>انتخاب هوشمند</span>
          </div>
        </div>

        <div className={styles.messageBlock}>
          <div className={styles.loadingTitle}>دنیای کامل لوازم خانه، در مارشال</div>
          <div className={styles.loadingSubtitle}>
            از انتخاب هوشمند تا خریدی مطمئن؛ همه‌چیز برای خانه‌ای بهتر
          </div>
          <div className={styles.currentAppliance} key={activeAppliance.label}>
            <span className={`${styles.currentDot} ${isBlue ? styles.dotBlue : styles.dotRed}`} />
            در حال نمایش: {activeAppliance.label}
          </div>
        </div>

        <div className={styles.categoryShowcase} aria-label="دسته‌بندی محصولات مارشال">
          {appliances.map((item, index) => (
            <div
              key={item.id}
              className={`${styles.categoryItem} ${index === activeIndex ? styles.categoryItemActive : ""} ${index % 2 === 0 ? styles.categoryBlue : styles.categoryRed}`}
            >
              <span className={styles.categoryNumber}>{String(index + 1).padStart(2, "0")}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        <div className={styles.benefitStrip}>
          <div className={styles.benefitItem}>
            <span className={styles.benefitIcon}>✓</span>
            <span>انتخاب مطمئن</span>
          </div>
          <div className={styles.benefitItem}>
            <span className={styles.benefitIcon}>✦</span>
            <span>تنوع لوازم خانه</span>
          </div>
          <div className={styles.benefitItem}>
            <span className={styles.benefitIcon}>⌁</span>
            <span>همراه خرید شما</span>
          </div>
        </div>

        <div className={styles.progressArea}>
          <div className={styles.progressTrack}>
            <span className={styles.progressBar} />
          </div>
          <div className={styles.progressMeta}>
            <span>MARSHAL STORE</span>
            <span className={styles.progressDots}>
              {appliances.map((item, index) => (
                <i
                  key={item.id}
                  className={index === activeIndex ? styles.progressDotActive : undefined}
                />
              ))}
            </span>
            <span>لوازم خانه و آشپزخانه</span>
          </div>
        </div>
      </div>

      <div className={styles.footerLine}>
        <span>کیفیت، اعتماد، انتخاب بهتر</span>
        <span className={styles.footerAccent}>MARSHAL</span>
      </div>
    </main>
  );
}
