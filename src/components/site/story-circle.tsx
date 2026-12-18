"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import type { StoryData } from "@/lib/types";
import { cn } from "@/lib/utils";

const IMAGE_DURATION_MS = 6000;
const VIDEO_MAX_MS = 30000;

/**
 * Instagram-style circular stories + fullscreen viewer with progress bars,
 * auto-advance, video support and keyboard navigation.
 */
export function StoryCircle({ stories }: { stories: StoryData[] }) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (stories.length === 0) return null;

  return (
    <>
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:gap-5 sm:px-0">
        {stories.map((story, i) => (
          <button
            key={story.id}
            onClick={() => setViewerIndex(i)}
            className="group flex w-16 shrink-0 snap-start flex-col items-center gap-1.5 touch-manipulation sm:w-20"
            aria-label={`مشاهده استوری ${story.title}`}
          >
            <span className="story-ring grid size-16 place-items-center rounded-full p-[2.5px] transition-transform group-hover:scale-105 sm:size-20">
              <span className="relative size-full overflow-hidden rounded-full bg-white ring-2 ring-white">
                <Image
                  src={story.coverImage || (story.mediaType === "IMAGE" ? story.mediaUrl : "")}
                  alt={story.title}
                  fill
                  sizes="80px"
                  className="object-cover"
                 unoptimized />
              </span>
            </span>
            <span className="w-full truncate text-center text-xs font-medium">{story.title}</span>
          </button>
        ))}
      </div>

      {viewerIndex !== null && (
        <StoryViewer
          stories={stories}
          startIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </>
  );
}

function StoryViewer({
  stories,
  startIndex,
  onClose,
}: {
  stories: StoryData[];
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(true);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  const story = stories[index];

  const goNext = useCallback(() => {
    setProgress(0);
    if (index < stories.length - 1) setIndex(index + 1);
    else onClose();
  }, [index, stories.length, onClose]);

  const goPrev = useCallback(() => {
    setProgress(0);
    if (index > 0) setIndex(index - 1);
  }, [index, onClose]);

  // Auto-advance for image stories.
  useEffect(() => {
    if (!story || story.mediaType !== "IMAGE") return;
    const started = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - started;
      const pct = Math.min((elapsed / IMAGE_DURATION_MS) * 100, 100);
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(timer);
        goNext();
      }
    }, 50);
    return () => clearInterval(timer);
  }, [story, goNext]);

  // Reset video playback on story change; play/pause events keep the state in sync.
  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      v.currentTime = 0;
      v.play().catch(() => setVideoPlaying(false));
    }
  }, [index]);

  // Keyboard navigation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") goNext();
      if (e.key === "ArrowRight") goPrev();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [goNext, goPrev, onClose]);

  if (!story) return null;

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play();
      setVideoPlaying(true);
    } else {
      v.pause();
      setVideoPlaying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95"
      role="dialog"
      aria-modal="true"
      aria-label={`استوری: ${story.title}`}
    >
      {/* Close */}
      <button
        onClick={onClose}
        aria-label="بستن"
        className="absolute right-4 top-4 z-20 grid size-10 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
      >
        <X className="size-5" aria-hidden />
      </button>

      {/* Progress bars */}
      <div className="absolute inset-x-4 top-4 z-10 flex gap-1 sm:inset-x-1/4">
        {stories.map((s, i) => (
          <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/25">
            <div
              className={cn("h-full rounded-full bg-white transition-[width] duration-75")}
              style={{ width: i < index ? "100%" : i === index ? `${progress}%` : "0%" }}
            />
          </div>
        ))}
      </div>

      {/* Title + mute */}
      <div className="absolute bottom-5 left-1/2 z-20 flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-3 rounded-full bg-black/45 px-4 py-2 backdrop-blur">
        <span className="truncate text-sm font-bold text-white">{story.title}</span>
        {story.mediaType === "VIDEO" && (
          <span className="ms-auto flex gap-1">
            <button
              onClick={togglePlay}
              aria-label={videoPlaying ? "توقف پخش" : "پخش"}
              className="grid size-8 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              {videoPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "فعال‌سازی صدا" : "بی‌صدا"}
              className="grid size-8 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </button>
          </span>
        )}
      </div>

      {/* Media area with tap zones */}
      <div className="relative flex h-[76dvh] w-[min(92vw,420px)] items-center justify-center overflow-hidden rounded-2xl bg-black">
        {/* In RTL: right zone = previous, left zone = next */}
        <button
          className="absolute inset-y-0 right-0 z-10 w-1/3"
          onClick={goPrev}
          aria-label="استوری قبلی"
        />
        <button
          className="absolute inset-y-0 left-0 z-10 w-1/3"
          onClick={goNext}
          aria-label="استوری بعدی"
        />

        {story.mediaType === "IMAGE" ? (
          <Image
            src={story.mediaUrl}
            alt={story.title}
            fill
            sizes="(max-width: 768px) 92vw, 420px"
            className="object-contain"
            priority
           unoptimized />
        ) : (
          <video
            ref={videoRef}
            src={story.mediaUrl}
            className="size-full object-contain"
            playsInline
            muted={muted}
            autoPlay
            controls
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration > 0) {
                const elapsed = v.currentTime * 1000;
                setProgress(Math.min((elapsed / Math.min(v.duration * 1000, VIDEO_MAX_MS)) * 100, 100));
              }
            }}
            onPlay={() => setVideoPlaying(true)}
            onPause={() => setVideoPlaying(false)}
            onEnded={goNext}
          />
        )}

        {/* Arrow hints */}
        <ChevronRight className="pointer-events-none absolute right-2 top-1/2 size-6 -translate-y-1/2 text-white/40" aria-hidden />
        <ChevronLeft className="pointer-events-none absolute left-2 top-1/2 size-6 -translate-y-1/2 text-white/40" aria-hidden />
      </div>
    </div>
  );
}
