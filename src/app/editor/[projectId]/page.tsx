import { auth } from "@clerk/nextjs/server";
import EditorContainer from "@/components/editor/editor-container";

interface ProjectEditorPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

export default async function ProjectEditorPage({
  params,
}: ProjectEditorPageProps) {
  await auth.protect();

  const { projectId } = await params;

  return <EditorContainer projectId={projectId} />;
}
