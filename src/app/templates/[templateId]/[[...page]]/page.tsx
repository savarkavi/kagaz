import { notFound } from "next/navigation";
import { getTemplateEntry } from "@/templates/registry";

interface TemplatePreviewPageProps {
  params: Promise<{
    templateId: string;
    page?: string[];
  }>;
}

export default async function TemplatePreviewPage({
  params,
}: TemplatePreviewPageProps) {
  const { templateId, page } = await params;

  const entry = getTemplateEntry(templateId);

  if (!entry) {
    notFound();
  }

  if (page && page.length > 1) {
    notFound();
  }

  const TemplateComponent = entry.component;
  const data = entry.mockData;

  const subpage = page?.[0];
  const basePath = `/templates/${templateId}`;

  return (
    <TemplateComponent data={data} basePath={basePath} subpage={subpage} />
  );
}
