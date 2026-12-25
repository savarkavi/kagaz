"use client";

import { getVideoThumbnailUrl } from "@/lib/cloudinary";
import { PortfolioData } from "@/types/portfolio";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Observer } from "gsap/Observer";
import { useEffect, useRef, useState } from "react";
import ArtworkLightbox from "./artwork-lightbox";
import BlurImage from "./blur-image";

gsap.registerPlugin(useGSAP, Observer);

interface ImageShowcaseProps {
  data: PortfolioData;
}

const MAX_ROTATION_X = 52;
const TEXT_ROW_GAP = 28;
const CARD_WIDTH_CLASS = "w-[84vw] md:w-[min(48vw,85vh)]";
const SIDE_COLUMN_WIDTH_CLASS = "w-[calc((100vw-min(48vw,85vh))/2.5-4.5rem)]";

const ImageShowcase = ({ data }: ImageShowcaseProps) => {
  const works = data.artworks;
  const worksOrderKey = works
    .map((work) => `${work.mediaType}:${work.mediaUrl}`)
    .join("|");
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const jumpToRef = useRef<((index: number) => void) | null>(null);
  const observerRef = useRef<Observer | null>(null);
  const activeIndexRef = useRef(0);
  const isLightboxOpenRef = useRef(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const isOpen = lightboxIndex !== null;
    isLightboxOpenRef.current = isOpen;
    if (isOpen) {
      observerRef.current?.disable();
    } else {
      observerRef.current?.enable();
    }
  }, [lightboxIndex]);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage || works.length === 0) return;

      const cards = gsap.utils.toArray<HTMLElement>("[data-showcase-card]");
      const titleRows = gsap.utils.toArray<HTMLElement>(
        "[data-showcase-title]",
      );
      const titleIndicators = gsap.utils.toArray<HTMLElement>(
        "[data-showcase-indicator]",
      );
      const infoRows = gsap.utils.toArray<HTMLElement>("[data-showcase-info]");
      if (cards.length === 0) return;

      const count = cards.length;
      const half = count / 2;
      const state = { progress: 0 };
      let targetProgress = 0;
      let lastRestIndex = 0;

      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          standard: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const reduceMotion = Boolean(context.conditions?.reduceMotion);

          let vh = window.innerHeight;
          let spacingY = vh * 0.56;
          let depthZ = vh * 0.22;
          let snapCall: gsap.core.Tween | null = null;

          const measure = () => {
            vh = window.innerHeight;
            const cardHeight = cards[0]?.offsetHeight || vh * 0.48;
            const tiltRad = (MAX_ROTATION_X * Math.PI) / 180;
            const projectedHalf = reduceMotion
              ? cardHeight * 0.5
              : cardHeight * 0.5 * Math.cos(tiltRad);

            spacingY = vh * 0.425 + projectedHalf;
            depthZ = reduceMotion ? 0 : vh * 0.22;

            gsap.set(stage, {
              perspective: reduceMotion ? 0 : vh * 1.35,
            });
          };

          const render = () => {
            activeIndexRef.current =
              ((Math.round(state.progress) % count) + count) % count;

            for (let i = 0; i < count; i++) {
              const rawOffset = i - state.progress;
              const offset =
                count > 2 ? gsap.utils.wrap(-half, half, rawOffset) : rawOffset;
              const absOffset = Math.abs(offset);

              const rotationX = reduceMotion
                ? 0
                : gsap.utils.clamp(-78, 78, -offset * MAX_ROTATION_X);

              const y = offset * spacingY;
              const z = -Math.min(2, absOffset) * depthZ;

              const cardAlpha =
                absOffset >= 1.85
                  ? 0
                  : absOffset <= 1
                    ? 1 - absOffset * 0.65
                    : Math.max(0, 0.35 * (1 - (absOffset - 1) / 0.85));

              gsap.set(cards[i], {
                y,
                z,
                rotationX,
                autoAlpha: cardAlpha,
                zIndex: Math.round(count - absOffset),
              });

              const video = cards[i].querySelector("video");
              if (video) {
                if (absOffset <= 0.6) {
                  if (video.paused) {
                    void video.play().catch(() => {});
                  }
                } else if (!video.paused) {
                  video.pause();
                }
              }

              const textY = offset * TEXT_ROW_GAP;
              const textAlpha =
                absOffset >= 2.5
                  ? 0
                  : absOffset <= 1
                    ? 0.42 + 0.58 * Math.pow(1 - absOffset, 1.4)
                    : absOffset <= 2
                      ? 0.42 - (absOffset - 1) * 0.24
                      : Math.max(0, 0.18 * (1 - (absOffset - 2) / 0.5));
              const textScale =
                1 + (reduceMotion ? 0 : 0.08 * Math.max(0, 1 - absOffset));
              const indicatorAlpha = Math.max(0, 1 - absOffset * 2.5);

              if (titleRows[i]) {
                gsap.set(titleRows[i], {
                  yPercent: -50,
                  y: textY,
                  scale: textScale,
                  autoAlpha: textAlpha,
                });
              }

              if (titleIndicators[i]) {
                gsap.set(titleIndicators[i], {
                  opacity: indicatorAlpha,
                });
              }

              if (infoRows[i]) {
                gsap.set(infoRows[i], {
                  yPercent: -50,
                  y: textY,
                  scale: textScale,
                  autoAlpha: textAlpha,
                });
              }
            }
          };

          const animateTo = (nextProgress: number, duration: number) => {
            gsap.to(state, {
              progress: nextProgress,
              duration: reduceMotion ? 0.01 : duration,
              ease: "power3.out",
              overwrite: "auto",
              onUpdate: render,
            });
          };

          const snapToNearest = () => {
            const deltaFromRest = targetProgress - lastRestIndex;
            let snapped = Math.round(targetProgress);

            if (
              Math.abs(deltaFromRest) >= 0.12 &&
              Math.abs(deltaFromRest) < 0.5
            ) {
              snapped = lastRestIndex + Math.sign(deltaFromRest);
            }

            lastRestIndex = snapped;
            targetProgress = snapped;
            animateTo(snapped, 0.55);
          };

          const scheduleSnap = (delay = 0.14) => {
            snapCall?.kill();
            snapCall = gsap.delayedCall(delay, snapToNearest);
          };

          jumpToRef.current = (index: number) => {
            snapCall?.kill();
            const offset =
              count > 2
                ? gsap.utils.wrap(-half, half, index - state.progress)
                : index - state.progress;
            const next = Math.round(state.progress + offset);
            lastRestIndex = next;
            targetProgress = next;
            animateTo(next, 0.65);
          };

          measure();
          render();

          if (count <= 1) return;

          const observer = Observer.create({
            target: window,
            type: "wheel,touch",
            tolerance: 6,
            preventDefault: true,
            onChangeY: (self) => {
              if (isLightboxOpenRef.current) return;
              const isWheel = self.event.type === "wheel";
              let delta = isWheel ? self.deltaY : -self.deltaY * 1.6;

              if (isWheel && (self.event as WheelEvent).deltaMode === 1) {
                delta *= 32;
              }

              const clampedDelta = gsap.utils.clamp(-240, 240, delta);
              const stepPx = Math.max(320, vh * 0.52);

              targetProgress += clampedDelta / stepPx;
              animateTo(targetProgress, 0.65);
              scheduleSnap(isWheel ? 0.14 : 0.08);
            },
            onRelease: () => {
              if (isLightboxOpenRef.current) return;
              scheduleSnap(0.05);
            },
          });
          observerRef.current = observer;
          if (isLightboxOpenRef.current) {
            observer.disable();
          }

          const handleKeyDown = (event: KeyboardEvent) => {
            if (isLightboxOpenRef.current) return;
            if (event.key === "ArrowDown" || event.key === "PageDown") {
              event.preventDefault();
              snapCall?.kill();
              lastRestIndex = Math.round(targetProgress) + 1;
              targetProgress = lastRestIndex;
              animateTo(targetProgress, 0.65);
            } else if (event.key === "ArrowUp" || event.key === "PageUp") {
              event.preventDefault();
              snapCall?.kill();
              lastRestIndex = Math.round(targetProgress) - 1;
              targetProgress = lastRestIndex;
              animateTo(targetProgress, 0.65);
            }
          };

          const handleResize = () => {
            measure();
            render();
          };

          window.addEventListener("keydown", handleKeyDown);
          window.addEventListener("resize", handleResize);

          return () => {
            jumpToRef.current = null;
            observerRef.current = null;
            observer.kill();
            snapCall?.kill();
            window.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("resize", handleResize);
          };
        },
      );
    },
    { scope: sectionRef, dependencies: [worksOrderKey], revertOnUpdate: true },
  );

  if (works.length === 0) {
    return (
      <section className="flex h-screen w-full items-center justify-center bg-[#1B1B1B] px-6 text-center">
        <p className="text-xs tracking-[0.08em] uppercase text-white/50">
          No works added yet
        </p>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-label="Featured works showcase"
      className="relative h-screen w-full touch-none overflow-hidden overscroll-none bg-[#1B1B1B]"
    >
      <div
        aria-label="Work titles"
        className={`pointer-events-none fixed top-1/2 left-6 z-20 hidden -translate-y-1/2 md:block lg:left-8 ${SIDE_COLUMN_WIDTH_CLASS}`}
      >
        {works.map((work, index) => (
          <button
            key={`title-${work.mediaUrl}-${index}`}
            type="button"
            data-showcase-title
            onClick={() => jumpToRef.current?.(index)}
            className="pointer-events-auto absolute top-0 left-0 flex w-full origin-left items-center gap-2.5 text-left text-[12px] font-medium tracking-[0.08em] uppercase text-white will-change-transform"
          >
            <span
              data-showcase-indicator
              aria-hidden="true"
              className="shrink-0 text-[12px] leading-none"
            >
              ▸
            </span>
            <span className="w-5 shrink-0 tabular-nums text-white/80">
              {String(index + 1).padStart(2, "0")}
            </span>
            {work.title && <span className="truncate">{work.title}</span>}
          </button>
        ))}
      </div>

      <div
        ref={stageRef}
        className="relative flex h-full w-full items-center justify-center"
        style={{ transformStyle: "preserve-3d" }}
      >
        {works.map((work, index) => (
          <div
            key={`card-${work.mediaUrl}-${index}`}
            data-showcase-card
            role="button"
            tabIndex={0}
            aria-label={`View ${work.title ?? `Work ${index + 1}`} fullscreen`}
            onClick={() => {
              if (activeIndexRef.current === index) {
                setLightboxIndex(index);
              } else {
                jumpToRef.current?.(index);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setLightboxIndex(index);
              }
            }}
            className={`absolute aspect-video ${CARD_WIDTH_CLASS} cursor-pointer overflow-hidden bg-[#111111] will-change-transform`}
          >
            {work.mediaType === "video" ? (
              <video
                src={work.mediaUrl}
                poster={getVideoThumbnailUrl(work.mediaUrl, 1280)}
                muted
                loop
                playsInline
                preload="metadata"
                aria-label={work.title ?? `Work ${index + 1}`}
                className="size-full object-cover select-none"
                draggable={false}
              />
            ) : (
              <BlurImage
                src={work.mediaUrl}
                alt={work.title ?? `Work ${index + 1}`}
                width={1280}
                loading="eager"
                draggable={false}
                className="select-none"
              />
            )}
          </div>
        ))}
      </div>

      <div
        aria-label="Work information"
        className={`pointer-events-none fixed top-1/2 right-6 z-20 hidden -translate-y-1/2 md:block lg:right-8 ${SIDE_COLUMN_WIDTH_CLASS}`}
      >
        {works.map((work, index) => (
          <button
            key={`info-${work.mediaUrl}-${index}`}
            type="button"
            data-showcase-info
            onClick={() => jumpToRef.current?.(index)}
            className="pointer-events-auto absolute top-0 right-0 flex w-full origin-right items-center justify-end text-right text-[12px] font-medium tracking-[0.08em] uppercase text-white will-change-transform"
          >
            <span className="truncate">{work.info ?? ""}</span>
          </button>
        ))}
      </div>
      <ArtworkLightbox
        artworks={works}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </section>
  );
};

export default ImageShowcase;
