"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { Images, Settings, User } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import EditorHeader from "@/components/editor/editor-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface EditorContainerProps {
  projectId: string;
}

function EditorSkeleton() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-24">
      <div className="border-b pb-6">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-7 w-52 animate-pulse rounded bg-muted" />
            <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 animate-pulse rounded-lg bg-muted" />
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      </div>

      <div className="mt-6 h-11 w-full animate-pulse rounded-xl bg-muted sm:w-80" />
      <div className="mt-6 h-72 w-full animate-pulse rounded-xl bg-muted" />
    </main>
  );
}

export default function EditorContainer({ projectId }: EditorContainerProps) {
  const portfolio = useQuery(api.portfolios.getPortfolioById, {
    portfolioId: projectId,
  });

  if (portfolio === undefined) {
    return <EditorSkeleton />;
  }

  if (portfolio === null) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 pb-16 pt-32 text-center">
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

  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-20 pt-24">
      <EditorHeader portfolio={portfolio} />

      <div className="mt-6">
        <Tabs defaultValue="profile">
          <TabsList aria-label="Editor sections">
            <TabsTrigger value="profile">
              <User aria-hidden="true" />
              Profile
            </TabsTrigger>
            <TabsTrigger value="artworks">
              <Images aria-hidden="true" />
              Artworks
              <span className="ml-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted-foreground">
                {portfolio.artworks.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings aria-hidden="true" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Artist Profile</CardTitle>
                <CardDescription>
                  Name, bio, portrait, logo, and social links shown on your
                  portfolio.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Profile form will go here (Step 3). Currently saved artist name:{" "}
                <span className="font-medium text-foreground">
                  {portfolio.artistName}
                </span>
                .
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="artworks">
            <Card>
              <CardHeader>
                <CardTitle>Artworks</CardTitle>
                <CardDescription>
                  Upload, organize, and reorder the images and videos in your
                  portfolio.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Artworks manager will go here (Step 3). Currently{" "}
                <span className="font-medium text-foreground">
                  {portfolio.artworks.length}
                </span>{" "}
                {portfolio.artworks.length === 1 ? "artwork" : "artworks"}{" "}
                saved.
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Portfolio Settings</CardTitle>
                <CardDescription>
                  Update your portfolio title, URL slug, or delete this
                  portfolio.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Settings &amp; delete controls will go here (Step 3). Current
                slug:{" "}
                <span className="font-mono text-foreground">
                  /{portfolio.slug}
                </span>
                .
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
