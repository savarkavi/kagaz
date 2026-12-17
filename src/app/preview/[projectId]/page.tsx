import { auth } from "@clerk/nextjs/server";
import PreviewClient from "@/components/editor/preview-client";

interface PreviewPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

export default async function PreviewPage({ params }: PreviewPageProps) {
  await auth.protect();

  const { projectId } = await params;

  return <PreviewClient projectId={projectId} />;
}
