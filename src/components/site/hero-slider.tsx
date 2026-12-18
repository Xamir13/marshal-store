"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BannerData } from "@/lib/types";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 6000;

/** Large promotional hero slider (desktop + mobile images, autoplay, RTL). */
export function HeroSlider({ banners }: { banners: BannerData[] }) {
  const slides: BannerData[] =
    banners.length > 0
      ? banners
      : [
          {
            id: "fallback",
            title: "فروشگاه لوازم خانگی بلو هوم",
            subtitle: "انتخاب آسودگی برای خانه شما",
            description:
              "مجموعه‌ای کامل از کالاهای الکترونیک و لوازم خانگی؛ برای استعلام قیمت با ما تماس بگیرید.",
            // Editorial kitchen photo from Clay Banks on Unsplash.
            // The source page lists it as free to use under the Unsplash License.
            imageUrl:
              "https://images.unsplash.com/photo-1770063817031-f3b98dff347f?auto=format&fit=crop&w=1800&q=85",
            mobileImageUrl:
              "https://images.unsplash.com/photo-1770063817031-f3b98dff347f?auto=format&fit=crop&w=900&q=80",
            linkUrl: "/products",
            buttonText: "مشاهده محصولات",
          },
        ];

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const next = useCallback(() => setIndex((i) => (i + 1) % slides.length), [slides.length]);
  const prev = useCallback(
    () => setIndex((i) => (i - 1 + slides.length) % slides.length),
    [slides.length]
  );

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    timerRef.current = setInterval(next, AUTOPLAY_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [paused, next, slides.length]);

  return (
    <section
      aria-label="اسلایدر بنرهای فروشگاه"
      className="relative overflow-hidden rounded-xl border bg-muted"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="slider-track flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {slides.map((slide) => (
          <div key={slide.id} className="relative w-full shrink-0">
            <div className="relative aspect-[4/3] w-full sm:aspect-[16/7] lg:aspect-[21/8]">
              {slide.imageUrl ? (
                <>
                  {/* Mobile image (falls back to the main image) */}
                  <Image
                    src={slide.mobileImageUrl || slide.imageUrl}
                    alt={slide.id === "fallback" ? "آشپزخانه مدرن با لوازم خانگی استیل" : slide.title}
                    fill
                    priority={index === 0}
                    sizes="100vw"
                    className="object-cover md:hidden"
                   unoptimized />
                  {/* Desktop image */}
                  <Image
                    src={slide.imageUrl}
                    alt={slide.id === "fallback" ? "آشپزخانه مدرن با لوازم خانگی استیل" : slide.title}
                    fill
                    priority={index === 0}
                    sizes="(max-width: 1280px) 100vw, 1280px"
                    className="hidden object-cover md:block"
                   unoptimized />
                </>
              ) : (
                <div className="size-full bg-primary" aria-hidden />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-l from-black/60 via-black/30 to-transparent"
                aria-hidden
              />
              {slide.id === "fallback" && (
                <a
                  href="https://unsplash.com/photos/modern-kitchen-with-stainless-steel-appliances-and-white-cabinets-j1XuL3mwi8U"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-2 start-3 z-10 text-[10px] text-white/80 underline underline-offset-2"
                  aria-label="اعتبار عکس پس‌زمینه: Clay Banks در Unsplash"
                >
                  عکس: Clay Banks / Unsplash
                </a>
              )}
              <div className="absolute inset-0 flex flex-col justify-center gap-2 p-6 sm:p-10 lg:p-14">
                {slide.subtitle && (
                  <p className="text-sm font-bold text-brand-red sm:text-lg">{slide.subtitle}</p>
                )}
                <h2 className="max-w-xl text-xl font-black leading-relaxed text-white sm:text-3xl lg:text-4xl">
                  {slide.title}
                </h2>
                {slide.description && (
                  <p className="hidden max-w-lg text-sm leading-7 text-white/85 sm:block lg:text-base">
                    {slide.description}
                  </p>
                )}
                {slide.linkUrl && (
                  <Button asChild className="mt-2 w-fit bg-brand-red hover:bg-brand-red/90">
                    <Link href={slide.linkUrl}>{slide.buttonText || "مشاهده"}</Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {slides.length > 1 && (
        <>
          {/* In RTL: right chevron = previous, left chevron = next */}
          <button
            onClick={prev}
            aria-label="بنر قبلی"
            className="absolute right-2 top-1/2 z-10 grid size-11 -translate-y-1/2 touch-manipulation place-items-center rounded-full bg-white/85 text-foreground shadow-md transition hover:bg-white sm:right-3 sm:size-10"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <button
            onClick={next}
            aria-label="بنر بعدی"
            className="absolute left-2 top-1/2 z-10 grid size-11 -translate-y-1/2 touch-manipulation place-items-center rounded-full bg-white/85 text-foreground shadow-md transition hover:bg-white sm:left-3 sm:size-10"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIndex(i)}
                aria-label={`رفتن به بنر ${i + 1}`}
                aria-current={i === index}
                className="grid h-7 w-6 touch-manipulation place-items-center"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-all",
                    i === index ? "w-6 bg-white" : "size-2 bg-white/50 hover:bg-white/80"
                  )}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
