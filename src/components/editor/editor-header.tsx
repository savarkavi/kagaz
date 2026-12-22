"use client";

import { useState } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { useMutation } from "convex/react";
import { ArrowLeft, ExternalLink, Globe, Loader2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { getMissingPublishFields } from "@/lib/portfolio-templates";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, handleConvexError } from "@/lib/utils";

interface EditorHeaderProps {
  portfolio: Doc<"portfolios">;
}

export default function EditorHeader({ portfolio }: EditorHeaderProps) {
  const [isTogglingPublish, setIsTogglingPublish] = useState(false);
  const togglePublish = useMutation(api.portfolios.togglePublish);

  const handleTogglePublish = async () => {
    const nextState = !portfolio.isPublished;

    if (nextState) {
      const missingFields = getMissingPublishFields(portfolio);
      if (missingFields.length > 0) {
        toast.add({
          type: "error",
          description: `Complete all required fields before publishing.`,
        });
        return;
      }
    }

    setIsTogglingPublish(true);

    try {
      await togglePublish({
        portfolioId: portfolio._id,
        isPublished: nextState,
      });

      toast.add({
        type: "success",
        description: nextState
          ? "Portfolio published."
          : "Portfolio moved back to draft.",
      });
    } catch (error) {
      handleConvexError(error, "Unable to update publish status.");
    } finally {
      setIsTogglingPublish(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          Back to Portfolios
        </Link>
        <UserButton />
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h1 className="truncate text-base font-semibold tracking-tight">
            {portfolio.title}
          </h1>
          <span
            className={
              portfolio.isPublished
                ? "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                : "inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
            }
          >
            <span
              aria-hidden="true"
              className={
                portfolio.isPublished
                  ? "size-1.5 rounded-full bg-emerald-500"
                  : "size-1.5 rounded-full bg-muted-foreground/50"
              }
            />
            {portfolio.isPublished ? "Published" : "Draft"}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px]">
            {portfolio.templateId}
          </span>
          <span className="truncate font-mono text-[11px]">
            kagaz.art/{portfolio.slug}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {portfolio.isPublished ? (
          <Link
            href={`/${portfolio.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8 flex-1 rounded-lg px-3 text-xs",
            )}
          >
            View Live
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </Link>
        ) : (
          <Link
            href={`/preview/${portfolio._id}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-8 flex-1 rounded-lg px-3 text-xs",
            )}
          >
            Preview Draft
            <ExternalLink aria-hidden="true" className="size-3.5" />
          </Link>
        )}

        <Button
          type="button"
          size="sm"
          variant={portfolio.isPublished ? "outline" : "default"}
          disabled={isTogglingPublish}
          onClick={handleTogglePublish}
          className="h-8 flex-1 rounded-lg px-3 text-xs font-semibold"
        >
          {isTogglingPublish ? (
            <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
          ) : (
            <Globe aria-hidden="true" className="size-3.5" />
          )}
          {portfolio.isPublished ? "Unpublish" : "Publish"}
        </Button>
      </div>
    </div>
  );
}
