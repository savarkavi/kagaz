"use client";

import { getVideoThumbnailUrl } from "@/lib/cloudinary";
import type { PortfolioData } from "@/types/portfolio";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import ArtworkLightbox from "./artwork-lightbox";
import BlurImage from "./blur-image";

gsap.registerPlugin(useGSAP);

function WorkVideo({
  src,
  label,
}: {
  src: string;
  label: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const playVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    void video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {});
  };

  const pauseVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    setIsPlaying(false);
  };

  return (
    <div
      onMouseEnter={playVideo}
      onMouseLeave={pauseVideo}
      className="relative size-full"
    >
      <video
        ref={videoRef}
        src={src}
        poster={getVideoThumbnailUrl(src, 800)}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 bottom-2.5 bg-black/60 px-2 py-0.5 text-[10px] font-medium tracking-[0.08em] uppercase text-white/90 transition-opacity duration-200 ${
          isPlaying ? "opacity-0" : "opacity-100"
        }`}
      >
        ▶ Video
      </span>
    </div>
  );
}

interface WorksListProps {
  data: PortfolioData;
  activeCategory: string;
}

const WorksList = ({ data, activeCategory }: WorksListProps) => {
  const containerRef = useRef<HTMLElement>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filteredArtworks =
    activeCategory === "all"
      ? data.artworks
      : data.artworks.filter(
          (artwork) =>
            artwork.category?.toLowerCase() === activeCategory.toLowerCase(),
        );

  const worksOrderKey = filteredArtworks
    .map((artwork) => `${artwork.mediaType}:${artwork.mediaUrl}`)
    .join("|");

  useGSAP(
    () => {
      if (filteredArtworks.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-work-card]",
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            ease: "power2.out",
            clearProps: "transform",
          },
        );
      });
    },
    {
      scope: containerRef,
      dependencies: [activeCategory, worksOrderKey],
      revertOnUpdate: true,
    },
  );

  if (filteredArtworks.length === 0) {
    return (
      <section className="mx-auto mt-24 w-full text-center">
        <p className="text-xs tracking-[0.08em] uppercase text-white/50">
          No works added yet
        </p>
      </section>
    );
  }

  return (
    <>
      <section
        ref={containerRef}
        aria-label="Works gallery"
        className="mx-auto mt-14 w-full max-w-380 sm:mt-16"
      >
        <div className="grid grid-cols-1 gap-x-6 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {filteredArtworks.map((artwork, index) => (
            <figure
              key={`${artwork.mediaUrl}-${index}`}
              data-work-card
              className="flex flex-col gap-3 motion-safe:opacity-0"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                aria-label={`View ${artwork.title ?? `Work ${index + 1}`} fullscreen`}
                className="group relative aspect-3/2 w-full cursor-pointer overflow-hidden bg-[#111111] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {artwork.mediaType === "video" ? (
                  <WorkVideo
                    src={artwork.mediaUrl}
                    label={artwork.title ?? `Work ${index + 1}`}
                  />
                ) : (
                  <BlurImage
                    src={artwork.mediaUrl}
                    alt={artwork.title ?? `Work ${index + 1}`}
                    width={900}
                    className="transition-[opacity,transform] duration-500 group-hover:scale-[1.02]"
                  />
                )}
              </button>
              {(artwork.title || artwork.info) && (
                <figcaption className="flex flex-col gap-0.5">
                  {artwork.title && (
                    <span className="truncate text-[11px] font-medium tracking-[0.06em] uppercase text-white">
                      {artwork.title}
                    </span>
                  )}
                  {artwork.info && (
                    <span className="truncate text-[10px] tracking-[0.06em] uppercase text-white/50">
                      {artwork.info}
                    </span>
                  )}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </section>

      <ArtworkLightbox
        artworks={filteredArtworks}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </>
  );
};

export default WorksList;
