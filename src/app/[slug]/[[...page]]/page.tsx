import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";
import { getTemplateEntry } from "@/templates/registry";
import { toPortfolioData } from "@/templates/to-portfolio-data";

interface PublicPortfolioPageProps {
  params: Promise<{
    slug: string;
    page?: string[];
  }>;
}

export async function generateMetadata({
  params,
}: PublicPortfolioPageProps): Promise<Metadata> {
  const { slug } = await params;

  const portfolio = await fetchQuery(api.portfolios.getPublicPortfolioBySlug, {
    slug,
  });

  if (!portfolio) {
    return {
      title: "Portfolio Not Found — Kagaz",
    };
  }

  const title = portfolio.artistRole
    ? `${portfolio.artistName} — ${portfolio.artistRole}`
    : portfolio.artistName;

  return {
    title,
    description:
      portfolio.artistBio?.slice(0, 160) ||
      `Portfolio of ${portfolio.artistName}`,
  };
}

export default async function PublicPortfolioPage({
  params,
}: PublicPortfolioPageProps) {
  const { slug, page } = await params;

  if (page && page.length > 1) {
    notFound();
  }

  const portfolio = await fetchQuery(api.portfolios.getPublicPortfolioBySlug, {
    slug,
  });

  if (!portfolio) {
    notFound();
  }

  const entry = getTemplateEntry(portfolio.templateId);

  if (!entry) {
    notFound();
  }

  const TemplateComponent = entry.component;
  const data = toPortfolioData(portfolio, entry.mockData, {
    useFallbackForOptional: false,
  });
  const subpage = page?.[0];
  const basePath = `/${portfolio.slug}`;

  return (
    <TemplateComponent data={data} basePath={basePath} subpage={subpage} />
  );
}
