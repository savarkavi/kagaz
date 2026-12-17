"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type {
  EditorToPreviewMessage,
  PreviewSubpage,
  PreviewToEditorMessage,
} from "@/lib/preview-messages";
import { getTemplateEntry } from "@/templates/registry";
import { toPortfolioData } from "@/templates/to-portfolio-data";
import type { PortfolioData } from "@/types/portfolio";

interface PreviewClientProps {
  projectId: string;
}

function parseSubpage(segment: string | undefined): PreviewSubpage {
  if (segment === "works" || segment === "about") {
    return segment;
  }
  return undefined;
}

function postToParent(message: PreviewToEditorMessage) {
  if (window.parent && window.parent !== window) {
    window.parent.postMessage(message, window.location.origin);
  }
}

export default function PreviewClient({ projectId }: PreviewClientProps) {
  const portfolio = useQuery(api.portfolios.getPortfolioById, {
    portfolioId: projectId,
  });

  const [draftData, setDraftData] = useState<PortfolioData | null>(null);
  const [subpage, setSubpage] = useState<PreviewSubpage>(undefined);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<EditorToPreviewMessage>) => {
      if (event.origin !== window.location.origin) return;
      const msg = event.data;
      if (!msg || typeof msg !== "object" || !("type" in msg)) return;

      if (msg.type === "KAGAZ_PREVIEW_DATA") {
        setDraftData(msg.data);
      } else if (msg.type === "KAGAZ_PREVIEW_SUBPAGE") {
        setSubpage(parseSubpage(msg.subpage));
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    if (portfolio) {
      postToParent({ type: "KAGAZ_PREVIEW_READY" });
    }
  }, [portfolio]);

  if (portfolio === undefined) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#1B1B1B] text-white/60">
        <p className="text-xs tracking-[0.08em] uppercase">Loading preview…</p>
      </main>
    );
  }

  if (portfolio === null) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#1B1B1B] px-6 text-center text-white/60">
        <p className="text-xs tracking-[0.08em] uppercase">
          Portfolio not found
        </p>
      </main>
    );
  }

  const entry = getTemplateEntry(portfolio.templateId);

  if (!entry) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-[#1B1B1B] px-6 text-center text-white/60">
        <p className="text-xs tracking-[0.08em] uppercase">
          Template not found
        </p>
      </main>
    );
  }

  const TemplateComponent = entry.component;
  const savedData = toPortfolioData(portfolio, entry.mockData);
  const activeData = draftData ?? savedData;
  const basePath = `/preview/${projectId}`;

  const handleLinkClickCapture = (
    event: React.MouseEvent<HTMLDivElement>,
  ) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest("a");
    if (!anchor) return;

    const rawHref = anchor.getAttribute("href");
    if (!rawHref) return;

    if (rawHref === basePath || rawHref.startsWith(`${basePath}/`)) {
      event.preventDefault();
      event.stopPropagation();

      const rest = rawHref.slice(basePath.length).replace(/^\/+/, "");
      const nextSubpage = parseSubpage(rest || undefined);
      setSubpage(nextSubpage);
      postToParent({
        type: "KAGAZ_PREVIEW_SUBPAGE_CHANGE",
        subpage: nextSubpage,
      });
    }
  };

  return (
    <div onClickCapture={handleLinkClickCapture}>
      <TemplateComponent
        data={activeData}
        basePath={basePath}
        subpage={subpage}
        isPreview
      />
    </div>
  );
}
