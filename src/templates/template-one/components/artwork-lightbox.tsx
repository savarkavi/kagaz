"use client";

import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getVideoThumbnailUrl } from "@/lib/cloudinary";
import type { Artwork } from "@/types/portfolio";
import BlurImage from "./blur-image";

interface ArtworkLightboxProps {
  artworks: readonly Artwork[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export default function ArtworkLightbox({
  artworks,
  activeIndex,
  onClose,
  onNavigate,
}: ArtworkLightboxProps) {
  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < artworks.length;
  const total = artworks.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      } else if (event.key === "ArrowLeft" && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        onNavigate((activeIndex - 1 + total) % total);
      } else if (event.key === "ArrowRight" && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        onNavigate((activeIndex + 1) % total);
      }
    };

    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown, { capture: true });
    };
  }, [isOpen, activeIndex, total, onClose, onNavigate]);

  if (!isOpen || activeIndex === null) {
    return null;
  }

  const artwork = artworks[activeIndex];
  const handlePrev = () => onNavigate((activeIndex - 1 + total) % total);
  const handleNext = () => onNavigate((activeIndex + 1) % total);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={artwork.title || `Artwork ${activeIndex + 1}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[100] flex flex-col bg-[#141414]/95 text-white backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="flex shrink-0 items-center justify-between px-6 py-4 sm:px-8">
        <div className="flex items-center gap-2.5 text-[11px] font-medium tracking-[0.08em] uppercase text-white/60">
          <span className="tabular-nums">
            {String(activeIndex + 1).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
          </span>
          {artwork.category && (
            <>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span className="capitalize text-white/75">
                {artwork.category}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close fullscreen view"
          className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.08em] uppercase text-white/70 transition-colors hover:text-white"
        >
          <span className="hidden sm:inline">Close</span>
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16"
      >
        {total > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous artwork"
            className="hidden sm:inline-flex absolute left-5 top-1/2 -translate-y-1/2 size-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/80 transition-colors hover:border-white/40 hover:text-white"
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
        )}

        {artwork.mediaType === "video" ? (
          <video
            key={artwork.mediaUrl}
            src={artwork.mediaUrl}
            poster={getVideoThumbnailUrl(artwork.mediaUrl, 1280)}
            controls
            autoPlay
            playsInline
            className="max-h-[76vh] max-w-full object-contain sm:max-w-[82vw]"
          />
        ) : (
          <BlurImage
            key={artwork.mediaUrl}
            src={artwork.mediaUrl}
            alt={artwork.title || `Artwork ${activeIndex + 1}`}
            width={1920}
            mode="contain"
            loading="eager"
            draggable={false}
            className="max-h-[76vh] max-w-full object-contain select-none sm:max-w-[82vw]"
          />
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next artwork"
            className="hidden sm:inline-flex absolute right-5 top-1/2 -translate-y-1/2 size-10 items-center justify-center rounded-full border border-white/15 bg-black/40 text-white/80 transition-colors hover:border-white/40 hover:text-white"
          >
            <ChevronRight aria-hidden="true" className="size-5" />
          </button>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-3 px-6 py-5 text-center sm:px-8">
        {(artwork.title || artwork.info) && (
          <div className="flex max-w-2xl flex-col gap-1">
            {artwork.title && (
              <h2 className="text-xs font-medium tracking-[0.08em] uppercase text-white sm:text-[13px]">
                {artwork.title}
              </h2>
            )}
            {artwork.info && (
              <p className="text-[11px] tracking-[0.06em] uppercase text-white/55">
                {artwork.info}
              </p>
            )}
          </div>
        )}

        {total > 1 && (
          <div className="flex items-center gap-4 sm:hidden">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous artwork"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white/80"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next artwork"
              className="inline-flex size-9 items-center justify-center rounded-full border border-white/20 text-white/80"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
