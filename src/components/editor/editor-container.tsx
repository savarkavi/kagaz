"use client";

import type * as React from "react";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { Images, Settings, User } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { getTemplateMeta } from "@/lib/portfolio-templates";
import type { PreviewSubpage } from "@/lib/preview-messages";
import { getTemplateEntry } from "@/templates/registry";
import { toPortfolioData } from "@/templates/to-portfolio-data";
import ArtistProfileForm, {
  type ArtistProfileFormValues,
} from "@/components/editor/artist-profile-form";
import ArtworksForm, {
  type ArtworksFormValues,
} from "@/components/editor/artworks-form";
import EditorHeader from "@/components/editor/editor-header";
import EditorPreviewPane from "@/components/editor/editor-preview-pane";
import PortfolioSettingsForm from "@/components/editor/portfolio-settings-form";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface EditorContainerProps {
  projectId: string;
}

const EDITOR_SIDEBAR_STYLE = {
  "--sidebar-width": "29rem",
  "--sidebar": "var(--background)",
  "--sidebar-foreground": "var(--foreground)",
  "--sidebar-border": "var(--border)",
} as React.CSSProperties;

function EditorSkeleton() {
  return (
    <div className="flex min-h-svh w-full">
      <aside className="hidden w-[29rem] shrink-0 flex-col border-r bg-background p-4 md:flex">
        <div className="space-y-3 border-b pb-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="size-7 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="flex gap-2 pt-1">
            <div className="h-8 flex-1 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 flex-1 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>

        <div className="mt-4 h-10 w-full animate-pulse rounded-xl bg-muted" />
        <div className="mt-4 h-72 w-full animate-pulse rounded-xl bg-muted" />
      </aside>

      <main className="flex flex-1 flex-col bg-muted/20">
        <div className="h-12 border-b bg-muted/30" />
        <div className="flex-1 bg-[#1B1B1B]" />
      </main>
    </div>
  );
}

export default function EditorContainer({ projectId }: EditorContainerProps) {
  const portfolio = useQuery(api.portfolios.getPortfolioById, {
    portfolioId: projectId,
  });

  const [profileDraft, setProfileDraft] =
    useState<ArtistProfileFormValues | null>(null);
  const [artworksDraft, setArtworksDraft] = useState<ArtworksFormValues | null>(
    null,
  );
  const [previewSubpage, setPreviewSubpage] =
    useState<PreviewSubpage>(undefined);

  const handleProfileDraftChange = useCallback(
    (draft: ArtistProfileFormValues) => {
      setProfileDraft(draft);
    },
    [],
  );

  const handleArtworksDraftChange = useCallback(
    (draft: ArtworksFormValues) => {
      setArtworksDraft(draft);
    },
    [],
  );

  const handleTabChange = useCallback((nextTab: unknown) => {
    if (nextTab === "artworks") {
      setPreviewSubpage((current) =>
        current === "about" ? "works" : current,
      );
    }
  }, []);

  const livePortfolioData = useMemo(() => {
    if (!portfolio) return null;

    const entry = getTemplateEntry(portfolio.templateId);
    if (!entry) return null;

    const mergedDoc = {
      ...portfolio,
      ...(profileDraft
        ? {
            artistName: profileDraft.artistName,
            artistRole: profileDraft.artistRole || undefined,
            artistLocation: profileDraft.artistLocation || undefined,
            artistEmail: profileDraft.artistEmail || undefined,
            artistBio: profileDraft.artistBio || undefined,
            artistPortrait: profileDraft.artistPortrait.url
              ? profileDraft.artistPortrait
              : undefined,
            artistLogo: profileDraft.artistLogo.url
              ? profileDraft.artistLogo
              : undefined,
            artistSocials: profileDraft.artistSocials.filter(
              (link) => link.url.trim().length > 0,
            ),
          }
        : {}),
      ...(artworksDraft
        ? {
            artworks: artworksDraft.artworks.map((artwork) => ({
              mediaUrl: artwork.mediaUrl,
              mediaType: artwork.mediaType,
              publicId: artwork.publicId,
              title: artwork.title || undefined,
              info: artwork.info || undefined,
              category: artwork.category || undefined,
            })),
          }
        : {}),
    };

    return toPortfolioData(mergedDoc, entry.mockData);
  }, [portfolio, profileDraft, artworksDraft]);

  if (portfolio === undefined) {
    return <EditorSkeleton />;
  }

  if (portfolio === null) {
    return (
      <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col items-center justify-center px-4 text-center">
        <Card className="w-full max-w-md p-6">
          <CardHeader className="p-0">
            <CardTitle className="text-lg">Portfolio not found</CardTitle>
            <CardDescription className="mt-1">
              This portfolio does not exist or you don&apos;t have permission to
              edit it.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-5 p-0">
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-9 rounded-lg px-4 font-semibold",
              )}
            >
              Back to Dashboard
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const template = getTemplateMeta(portfolio.templateId);

  return (
    <SidebarProvider defaultOpen={true} style={EDITOR_SIDEBAR_STYLE}>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="border-b px-6 py-4">
          <EditorHeader portfolio={portfolio} />
        </SidebarHeader>

        <SidebarContent className="px-6 py-5 [scrollbar-gutter:stable]">
          <Tabs defaultValue="profile" onValueChange={handleTabChange}>
            <TabsList
              aria-label="Editor sections"
              className="w-full sm:w-full"
            >
              <TabsTrigger value="profile" className="flex-1">
                <User aria-hidden="true" />
                Profile
              </TabsTrigger>
              <TabsTrigger value="artworks" className="flex-1">
                <Images aria-hidden="true" />
                Artworks
                <span className="ml-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground">
                  {artworksDraft
                    ? artworksDraft.artworks.length
                    : portfolio.artworks.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex-1">
                <Settings aria-hidden="true" />
                Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile">
              <ArtistProfileForm
                portfolio={portfolio}
                features={template.features.profile}
                onDraftChange={handleProfileDraftChange}
              />
            </TabsContent>

            <TabsContent value="artworks">
              <ArtworksForm
                portfolio={portfolio}
                features={template.features.artworks}
                onDraftChange={handleArtworksDraftChange}
              />
            </TabsContent>

            <TabsContent value="settings">
              <PortfolioSettingsForm portfolio={portfolio} />
            </TabsContent>
          </Tabs>
        </SidebarContent>

        <SidebarRail />
      </Sidebar>

      <SidebarInset className="h-svh overflow-hidden">
        {livePortfolioData && (
          <EditorPreviewPane
            portfolioId={portfolio._id}
            previewData={livePortfolioData}
            subpage={previewSubpage}
            onSubpageChange={setPreviewSubpage}
            leftToolbarSlot={
              <div className="flex items-center gap-2">
                <SidebarTrigger
                  aria-label="Toggle editor sidebar"
                  title="Toggle sidebar (Ctrl+B)"
                  className="size-8 rounded-lg border bg-background"
                />
                <Separator orientation="vertical" className="h-4" />
              </div>
            }
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
