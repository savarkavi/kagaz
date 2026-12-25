"use client";

import { useCallback, useState } from "react";
import {
  getCloudinaryLqipUrl,
  optimizeCloudinaryUrl,
} from "@/lib/cloudinary";
import { cn } from "@/lib/utils";

interface BlurImageProps {
  src: string;
  alt: string;
  width?: number;
  mode?: "fill" | "contain";
  loading?: "eager" | "lazy";
  draggable?: boolean;
  className?: string;
  wrapperClassName?: string;
}

export default function BlurImage({
  src,
  alt,
  width = 1200,
  mode = "fill",
  loading = "lazy",
  draggable,
  className,
  wrapperClassName,
}: BlurImageProps) {
  const lqipUrl = getCloudinaryLqipUrl(src);
  const optimizedUrl = optimizeCloudinaryUrl(src, width);
  const [loaded, setLoaded] = useState(!lqipUrl);

  const imgRef = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  if (mode === "contain") {
    return (
      <div
        className={cn(
          "relative inline-flex items-center justify-center",
          wrapperClassName,
        )}
      >
        {lqipUrl && !loaded && (
          <div className="pointer-events-none overflow-hidden bg-[#111111]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lqipUrl}
              alt=""
              aria-hidden="true"
              className="block h-[55vh] w-auto max-w-[75vw] scale-110 object-cover blur-xl"
            />
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={optimizedUrl}
          alt={alt}
          loading={loading}
          draggable={draggable}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={cn(
            "transition-opacity duration-500",
            loaded ? "relative opacity-100" : "absolute opacity-0",
            className,
          )}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative size-full overflow-hidden bg-[#111111]",
        wrapperClassName,
      )}
    >
      {lqipUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={lqipUrl}
          alt=""
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 size-full scale-110 object-cover blur-xl transition-opacity duration-500",
            loaded ? "opacity-0" : "opacity-100",
          )}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={optimizedUrl}
        alt={alt}
        loading={loading}
        draggable={draggable}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={cn(
          "relative size-full object-cover transition-opacity duration-500",
          loaded ? "opacity-100" : "opacity-0",
          className,
        )}
      />
    </div>
  );
}
