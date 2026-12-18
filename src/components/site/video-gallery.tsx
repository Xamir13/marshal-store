"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { VideoData } from "@/lib/types";

/** Video gallery with modal player (uploaded videos or external URLs). */
export function VideoGallery({ videos }: { videos: VideoData[] }) {
  const [active, setActive] = useState<VideoData | null>(null);

  if (videos.length === 0) return null;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {videos.map((video) => (
          <Dialog key={video.id}>
            <DialogTrigger asChild onClick={() => setActive(video)}>
              <button
                className="group overflow-hidden rounded-xl border bg-card text-start shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md"
                aria-label={`پخش ویدیو ${video.title}`}
              >
                <span className="relative block aspect-video overflow-hidden bg-muted">
                  {video.thumbnailUrl ? (
                    <Image
                      src={video.thumbnailUrl}
                      alt={video.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                     unoptimized />
                  ) : (
                    <span className="grid size-full place-items-center text-caption">پیش‌نمایش ویدیو</span>
                  )}
                  <span className="absolute inset-0 grid place-items-center bg-black/25 transition-colors group-hover:bg-black/15">
                    <span className="grid size-13 place-items-center rounded-full bg-white/95 shadow-lg transition-transform group-hover:scale-110">
                      <Play className="size-6 fill-brand-red text-brand-red ms-0.5" aria-hidden />
                    </span>
                  </span>
                </span>
                <span className="block p-4">
                  <span className="block font-bold">{video.title}</span>
                  {video.description && (
                    <span className="mt-1 block line-clamp-2 text-helper">{video.description}</span>
                  )}
                </span>
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
              <DialogHeader>
                <DialogTitle>{active?.title ?? video.title}</DialogTitle>
                {video.description && <DialogDescription>{video.description}</DialogDescription>}
              </DialogHeader>
              <video
                key={video.id}
                src={video.videoUrl}
                controls
                autoPlay
                playsInline
                className="aspect-video w-full rounded-lg bg-black"
              >
                مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
              </video>
            </DialogContent>
          </Dialog>
        ))}
      </div>
      {/* keep active in scope for potential future usage */}
      <span className="hidden">{active?.id}</span>
    </>
  );
}
