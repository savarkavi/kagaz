"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, Monitor, Smartphone } from "lucide-react";
import type { Id } from "../../../convex/_generated/dataModel";
import type {
  EditorToPreviewMessage,
  PreviewSubpage,
  PreviewToEditorMessage,
} from "@/lib/preview-messages";
import type { PortfolioData } from "@/types/portfolio";
import { cn } from "@/lib/utils";

type ViewportMode = "desktop" | "mobile";

const SUBPAGE_ITEMS: Array<{ label: string; value: PreviewSubpage }> = [
  { label: "Home", value: undefined },
  { label: "Works", value: "works" },
  { label: "About", value: "about" },
];

interface EditorPreviewPaneProps {
  portfolioId: Id<"portfolios">;
  previewData: PortfolioData;
  subpage: PreviewSubpage;
  onSubpageChange: (next: PreviewSubpage) => void;
  leftToolbarSlot?: React.ReactNode;
}

export default function EditorPreviewPane({
  portfolioId,
  previewData,
  subpage,
  onSubpageChange,
  leftToolbarSlot,
}: EditorPreviewPaneProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [viewportMode, setViewportMode] = useState<ViewportMode>("desktop");
  const [isIframeReady, setIsIframeReady] = useState(false);

  const postToPreview = (message: EditorToPreviewMessage) => {
    iframeRef.current?.contentWindow?.postMessage(
      message,
      window.location.origin,
    );
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent<PreviewToEditorMessage>) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;

      const msg = event.data;
      if (!msg || typeof msg !== "object" || !("type" in msg)) return;

      if (msg.type === "KAGAZ_PREVIEW_READY") {
        setIsIframeReady(true);
      } else if (msg.type === "KAGAZ_PREVIEW_SUBPAGE_CHANGE") {
        onSubpageChange(msg.subpage);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSubpageChange]);

  useEffect(() => {
    if (!isIframeReady) return;
    postToPreview({ type: "KAGAZ_PREVIEW_DATA", data: previewData });
  }, [isIframeReady, previewData]);

  useEffect(() => {
    if (!isIframeReady) return;
    postToPreview({ type: "KAGAZ_PREVIEW_SUBPAGE", subpage });
  }, [isIframeReady, subpage]);

  const isMobile = viewportMode === "mobile";

  return (
    <section
      aria-label="Live portfolio preview"
      className="flex h-full flex-col overflow-hidden bg-background"
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b bg-muted/30 px-3">
        <div className="flex items-center gap-2">
          {leftToolbarSlot}

          <div
            role="group"
            aria-label="Preview page"
            className="inline-flex items-center gap-0.5 rounded-lg border bg-background p-0.5"
          >
            {SUBPAGE_ITEMS.map((item) => {
              const active = subpage === item.value;
              return (
                <button
                  key={item.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSubpageChange(item.value)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Preview viewport size"
            className="inline-flex items-center gap-0.5 rounded-lg border bg-background p-0.5"
          >
            <button
              type="button"
              aria-pressed={!isMobile}
              aria-label="Desktop preview"
              title="Desktop preview"
              onClick={() => setViewportMode("desktop")}
              className={cn(
                "rounded-md p-1.5 transition-colors",
                !isMobile
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Monitor aria-hidden="true" className="size-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={isMobile}
              aria-label="Mobile preview"
              title="Mobile preview"
              onClick={() => setViewportMode("mobile")}
              className={cn(
                "rounded-md p-1.5 transition-colors",
                isMobile
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Smartphone aria-hidden="true" className="size-3.5" />
            </button>
          </div>

          <Link
            href={`/preview/${portfolioId}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open preview in new tab"
            title="Open preview in new tab"
            className="inline-flex items-center justify-center rounded-lg border bg-background p-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      <div
        className={cn(
          "relative flex flex-1 items-center justify-center overflow-hidden",
          isMobile ? "bg-muted/40 p-4" : "bg-[#1B1B1B]",
        )}
      >
        <div
          className={cn(
            "h-full overflow-hidden bg-[#1B1B1B] transition-[width] duration-200",
            isMobile
              ? "w-[390px] max-w-full rounded-2xl border shadow-md"
              : "w-full",
          )}
        >
          <iframe
            ref={iframeRef}
            src={`/preview/${portfolioId}`}
            title={
              isMobile
                ? "Mobile portfolio preview"
                : "Desktop portfolio preview"
            }
            onLoad={() => setIsIframeReady(true)}
            className="block size-full border-0"
          />
        </div>
      </div>
    </section>
  );
}
