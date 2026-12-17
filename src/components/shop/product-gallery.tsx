"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, X, ZoomIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProductImage } from "@/components/shop/product-image";
import { cn } from "@/lib/utils";

/**
 * Product image gallery with professional e-commerce magnifier:
 *  - Desktop: hovering the main image smoothly magnifies the exact area
 *    beneath the cursor (transform-origin tracking, contained, aspect-safe).
 *  - Touch devices: tapping the main image opens a fullscreen viewer with
 *    double-tap zoom, drag-to-pan and swipe navigation.
 * The zoom only affects the main stage — thumbnail navigation stays intact.
 */

const ZOOM_LEVEL = 2.4;
const HOVER_MEDIA_QUERY = "(hover: hover) and (pointer: fine)";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const gallery = images.filter((url) => typeof url === "string" && url.length > 0);
  const [active, setActive] = useState(0);
  const current = gallery[Math.min(active, Math.max(gallery.length - 1, 0))];

  /* ------------------------- desktop hover magnifier ---------------------- */
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [canHover, setCanHover] = useState(false);
  const [zooming, setZooming] = useState(false);

  // Cosmetic hint only: show the "move the cursor" chip on hover-capable devices.
  useEffect(() => {
    const mq = window.matchMedia(HOVER_MEDIA_QUERY);
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  /**
   * Professional magnifier: the transform-origin is written straight to the
   * DOM on every pointer move (no React re-render per pointer event), so the
   * zoom follows the cursor smoothly while the scale itself only toggles on
   * enter/leave with a soft transition. The stage is overflow-hidden, so the
   * magnified image can never spill outside its frame and proportions stay
   * intact (object-cover on a square stage = no stretching).
   *
   * Activation uses pointerType === "mouse" instead of only a media query, so
   * it also works on hybrid laptops and in environments where the media query
   * is unreliable; touch pointers never trigger the hover zoom (they open the
   * fullscreen viewer instead).
   */
  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const stage = stageRef.current;
    const img = imgRef.current;
    if (!stage || !img) return;
    const rect = stage.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);
    img.style.transformOrigin = `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`;
  }, []);

  const resetZoomOrigin = useCallback(() => {
    if (imgRef.current) imgRef.current.style.transformOrigin = "50% 50%";
  }, []);

  /* --------------------------- fullscreen viewer --------------------------- */
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showHint, setShowHint] = useState(false);
  const touchState = useRef<{ x: number; y: number; time: number; lastTap: number } | null>(null);

  const openViewer = (index: number) => {
    setViewerIndex(index);
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setViewerOpen(true);
    // Brief visible gesture hint for touch users (auto-hides).
    setShowHint(true);
    setTimeout(() => setShowHint(false), 3200);
  };

  const closeViewer = useCallback(() => setViewerOpen(false), []);

  const stepViewer = useCallback(
    (direction: 1 | -1) => {
      setViewerIndex((prev) => {
        const next = prev + direction;
        if (next < 0) return gallery.length - 1;
        if (next >= gallery.length) return 0;
        return next;
      });
      setZoomed(false);
      setPan({ x: 0, y: 0 });
    },
    [gallery.length]
  );

  const clampPan = useCallback((value: { x: number; y: number }) => {
    const max = ZOOM_LEVEL * 50 - 50; // % of container half-overflow
    return {
      x: Math.min(Math.max(value.x, -max), max),
      y: Math.min(Math.max(value.y, -max), max),
    };
  }, []);

  const onTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchState.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      lastTap: touchState.current?.lastTap ?? 0,
    };
  };

  const onTouchMove = (event: React.TouchEvent) => {
    const start = touchState.current;
    const touch = event.touches[0];
    if (!start || !touch || !zoomed) return;
    setPan(
      clampPan({
        x: touch.clientX - start.x,
        y: touch.clientY - start.y,
      })
    );
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    const start = touchState.current;
    const touch = event.changedTouches[0];
    touchState.current = null;
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const now = Date.now();

    // Double tap toggles the zoom level
    const isDoubleTap = now - start.lastTap < 320;
    if (isDoubleTap) {
      touchState.current = { ...start, lastTap: 0 };
      setZoomed((z) => !z);
      setPan({ x: 0, y: 0 });
      return;
    }
    touchState.current = { x: touch.clientX, y: touch.clientY, time: now, lastTap: now };

    if (zoomed) return; // panning handled in touchmove

    // Horizontal swipe navigates (RTL: swipe right → previous, left → next)
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      stepViewer(dx > 0 ? -1 : 1);
      return;
    }
    // Swipe down dismisses
    if (dy > 110 && Math.abs(dx) < 60) {
      closeViewer();
    }
  };

  const viewerImage = gallery[viewerIndex];

  if (gallery.length === 0 || !current) {
    return (
      <div
        role="img"
        aria-label={`تصویر ${title}`}
        className="flex aspect-square flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-muted/50 text-muted-foreground"
      >
        <ImageOff className="size-10" aria-hidden />
        <span className="text-sm font-medium">تصویری ثبت نشده است</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main stage — standardized BLUE HOME template canvas */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          resetZoomOrigin();
          setZooming(true);
        }}
        onPointerLeave={() => {
          setZooming(false);
          resetZoomOrigin();
        }}
        className={cn(
          "group relative aspect-[2/3] cursor-zoom-in overflow-hidden rounded-xl border bg-white",
          zooming && "cursor-crosshair"
        )}
      >
        <button
          type="button"
          onClick={() => openViewer(active)}
          aria-label="نمایش تصویر در حالت تمام‌صفحه"
          className="absolute inset-0 z-10 cursor-inherit"
          tabIndex={-1}
        />
        {/* Zoom wrapper: template + product scale together, proportions intact */}
        <div
          ref={imgRef}
          className="absolute inset-0 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: zooming ? `scale(${ZOOM_LEVEL})` : "scale(1)",
          }}
        >
          <ProductImage
            key={current}
            src={current}
            alt={title}
            priority
            quality={90}
            sizes="(max-width: 1024px) 100vw, 50vw"
            fillContainer
          />
        </div>

        {/* Hover hint (desktop only, hidden while zooming) */}
        {canHover && !zooming && (
          <span className="pointer-events-none absolute bottom-3 start-3 z-20 flex items-center gap-1.5 rounded-full bg-background/85 px-3 py-1.5 text-caption font-medium text-foreground shadow-sm backdrop-blur transition-opacity duration-200">
            <ZoomIn className="size-3.5" aria-hidden />
            برای بزرگ‌نمایی، نشانگر را روی تصویر حرکت دهید
          </span>
        )}

        {/* Tap hint (touch devices) */}
        <button
          type="button"
          onClick={() => openViewer(active)}
          className="absolute bottom-3 end-3 z-20 grid size-10 place-items-center rounded-full bg-background/85 text-foreground shadow-sm backdrop-blur transition-colors hover:bg-background md:hidden"
          aria-label="بزرگ‌نمایی تصویر"
        >
          <Maximize2 className="size-4.5" aria-hidden />
        </button>
      </div>

      {/* Thumbnails */}
      {gallery.length > 1 && (
        <div
          role="group"
          aria-label="تصاویر محصول"
          className="blue-home-scrollbar flex gap-2 overflow-x-auto pb-1"
        >
          {gallery.map((url, index) => (
            <button
              key={`${url}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`نمایش تصویر ${index + 1} از ${gallery.length}`}
              aria-current={index === active}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-lg border bg-white transition-all hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring sm:size-20",
                index === active
                  ? "border-primary ring-2 ring-ring"
                  : "border-border opacity-80"
              )}
            >
              <ProductImage src={url} alt={`${title} - تصویر ${index + 1}`} sizes="80px" compact />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen viewer (mobile-first, also works with mouse) */}
      <Dialog open={viewerOpen} onOpenChange={(open) => (open ? undefined : closeViewer())}>
        <DialogContent
          className="h-[100dvh] max-h-[100dvh] max-w-none rounded-none border-0 bg-background p-0 overflow-hidden [&>button]:hidden"
          onInteractOutside={(e) => e.preventDefault()}
          aria-describedby={undefined}
        >
          <DialogTitle className="sr-only">نمایش تصاویر {title}</DialogTitle>
          <DialogDescription className="sr-only">
            با دو ضربه روی تصویر بزرگ‌نمایی کنید؛ کشیدن انگشت برای جابجایی و تعویض تصویر.
          </DialogDescription>

          {/* Top bar */}
          <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-gradient-to-b from-background/90 to-transparent px-4 py-3">
            <span className="rounded-full bg-background/80 px-3 py-1 text-caption font-bold" dir="ltr">
              {viewerIndex + 1} / {gallery.length}
            </span>
            <button
              type="button"
              onClick={closeViewer}
              aria-label="بستن نمایش تمام‌صفحه"
              className="grid size-11 place-items-center rounded-full bg-background/85 text-foreground shadow-md transition-colors hover:bg-background"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          {/* Touch gesture hint (auto-hides) */}
          <div
            aria-hidden={!showHint}
            className={cn(
              "pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center transition-opacity duration-300",
              showHint ? "opacity-100" : "opacity-0"
            )}
          >
            <span className="flex items-center gap-1.5 rounded-full bg-background/90 px-3.5 py-1.5 text-caption font-medium text-foreground shadow-md backdrop-blur">
              <ZoomIn className="size-3.5" aria-hidden />
              دو ضربه: بزرگ‌نمایی • کشیدن: جابجایی تصویر
            </span>
          </div>

          {/* Image stage with gestures — standardized BLUE HOME template canvas */}
          <div
            className="flex h-full w-full touch-none select-none items-center justify-center overflow-hidden bg-white"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onDoubleClick={() => {
              setZoomed((z) => !z);
              setPan({ x: 0, y: 0 });
            }}
          >
            {viewerImage && (
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
                <div
                  className="relative aspect-[2/3] w-[min(94vw,58.67dvh)] max-h-[88dvh] transition-transform duration-200 ease-out will-change-transform"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomed ? ZOOM_LEVEL : 1})`,
                  }}
                  onClick={(e) => {
                    // Single tap on desktop preview devices toggles nothing;
                    // mobile zoom is handled by double-tap in touch handlers.
                    e.preventDefault();
                  }}
                >
                  <ProductImage
                    key={viewerImage}
                    src={viewerImage}
                    alt={title}
                    quality={95}
                    sizes="100vw"
                    fillContainer
                  />
                </div>
              </div>
            )}

            {gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => stepViewer(1)}
                  aria-label="تصویر بعدی"
                  className="absolute end-3 top-1/2 z-30 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/85 text-foreground shadow-md transition-colors hover:bg-background sm:end-5"
                >
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => stepViewer(-1)}
                  aria-label="تصویر قبلی"
                  className="absolute start-3 top-1/2 z-30 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/85 text-foreground shadow-md transition-colors hover:bg-background sm:start-5"
                >
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </>
            )}
          </div>

          {/* Bottom thumbnails */}
          {gallery.length > 1 && (
            <div className="absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background/90 to-transparent px-4 pb-4 pt-6">
              <div className="blue-home-scrollbar mx-auto flex max-w-full gap-2 overflow-x-auto">
                {gallery.map((url, index) => (
                  <button
                    key={`viewer-${url}-${index}`}
                    type="button"
                    onClick={() => {
                      setViewerIndex(index);
                      setZoomed(false);
                      setPan({ x: 0, y: 0 });
                    }}
                    aria-label={`نمایش تصویر ${index + 1}`}
                    aria-current={index === viewerIndex}
                    className={cn(
                      "relative size-14 shrink-0 overflow-hidden rounded-lg border bg-white transition-all",
                      index === viewerIndex
                        ? "border-primary ring-2 ring-ring"
                        : "border-border opacity-75"
                    )}
                  >
                    <ProductImage src={url} alt="" sizes="56px" compact />
                  </button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
