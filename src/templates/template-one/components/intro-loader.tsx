"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

const MAX_DISPLAY = 99;
const FALLBACK_TIMEOUT_SECONDS = 10;

const formatCount = (value: number) =>
  String(Math.min(MAX_DISPLAY, Math.max(0, Math.round(value)))).padStart(
    2,
    "0",
  );

const IntroLoader = () => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [isDone, setIsDone] = useState(false);

  useGSAP(
    (_context, contextSafe) => {
      const overlay = overlayRef.current;
      const countEl = countRef.current;
      if (!overlay || !countEl || !contextSafe) return;

      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      const counter = { value: 0 };
      let maxTarget = 0;
      let isFinishing = false;
      let hasExited = false;

      const renderCount = () => {
        countEl.textContent = formatCount(counter.value);
      };

      const fadeOut = contextSafe(() => {
        if (hasExited) return;
        hasExited = true;
        fallbackCall.kill();

        if (reduceMotion) {
          gsap.to(overlay, {
            autoAlpha: 0,
            duration: 0.2,
            ease: "power1.out",
            onComplete: () => setIsDone(true),
          });
          return;
        }

        const tl = gsap.timeline({
          onComplete: () => setIsDone(true),
        });

        tl.to(countEl, {
          y: -12,
          autoAlpha: 0,
          duration: 0.35,
          delay: 0.12,
          ease: "power2.in",
        }).to(
          overlay,
          {
            autoAlpha: 0,
            duration: 0.6,
            ease: "power2.inOut",
          },
          "-=0.15",
        );
      });

      const animateTo = contextSafe((target: number, isFinal: boolean) => {
        if (hasExited || (isFinishing && !isFinal)) return;

        if (isFinal) {
          isFinishing = true;
          fallbackCall.kill();
        }

        maxTarget = Math.max(maxTarget, target);

        if (reduceMotion) {
          counter.value = maxTarget;
          renderCount();
          if (isFinal) fadeOut();
          return;
        }

        const remainingRatio = (maxTarget - counter.value) / MAX_DISPLAY;
        const duration = isFinal
          ? Math.max(0.35, remainingRatio * 0.85)
          : Math.max(0.2, remainingRatio * 0.6);

        gsap.to(counter, {
          value: maxTarget,
          duration,
          ease: isFinal ? "power2.inOut" : "power2.out",
          overwrite: "auto",
          onUpdate: renderCount,
          onComplete: isFinal ? fadeOut : undefined,
        });
      });

      const fallbackCall = gsap.delayedCall(FALLBACK_TIMEOUT_SECONDS, () => {
        animateTo(MAX_DISPLAY, true);
      });

      const images = Array.from(document.querySelectorAll("img"));
      const total = images.length;

      if (total === 0) {
        animateTo(MAX_DISPLAY, true);
        return;
      }

      let settled = 0;
      const cleanups: Array<() => void> = [];

      const handleImageSettled = () => {
        settled += 1;
        const isFinal = settled >= total;
        const target = isFinal
          ? MAX_DISPLAY
          : Math.min(
              MAX_DISPLAY - 1,
              Math.round((settled / total) * MAX_DISPLAY),
            );
        animateTo(target, isFinal);
      };

      for (const img of images) {
        if (img.loading === "lazy") {
          img.loading = "eager";
        }

        if (img.complete) {
          settled += 1;
        } else {
          const onSettle = () => {
            img.removeEventListener("load", onSettle);
            img.removeEventListener("error", onSettle);
            handleImageSettled();
          };
          img.addEventListener("load", onSettle);
          img.addEventListener("error", onSettle);
          cleanups.push(() => {
            img.removeEventListener("load", onSettle);
            img.removeEventListener("error", onSettle);
          });
        }
      }

      if (settled >= total) {
        animateTo(MAX_DISPLAY, true);
      } else if (settled > 0) {
        animateTo(
          Math.min(
            MAX_DISPLAY - 1,
            Math.round((settled / total) * MAX_DISPLAY),
          ),
          false,
        );
      }

      return () => {
        cleanups.forEach((cleanup) => cleanup());
      };
    },
    { scope: overlayRef },
  );

  if (isDone) return null;

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-label="Loading"
      className="fixed inset-0 z-100 flex items-center justify-center bg-[#1B1B1B] text-white select-none"
    >
      <span
        ref={countRef}
        className="text-3xl font-light tracking-[-0.04em] tabular-nums"
      >
        00
      </span>
    </div>
  );
};

export default IntroLoader;
