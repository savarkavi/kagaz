import type { PortfolioData } from "@/types/portfolio";
import type { Doc } from "../../convex/_generated/dataModel";

function getRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function toPortfolioData(
  doc: Doc<"portfolios">,
  fallback: PortfolioData,
): PortfolioData {
  const docCustomFields = getRecord(doc.customFields);

  return {
    artistName: doc.artistName || fallback.artistName,
    artistRole: doc.artistRole || fallback.artistRole,
    artistEmail: doc.artistEmail || fallback.artistEmail,
    artistBio: doc.artistBio || fallback.artistBio,
    artistPortrait: doc.artistPortrait?.url || fallback.artistPortrait,
    artistLocation: doc.artistLocation || fallback.artistLocation,
    artistLogo: doc.artistLogo?.url || fallback.artistLogo,
    artistSocials: doc.artistSocials ?? fallback.artistSocials,
    artworks: doc.artworks.length > 0 ? doc.artworks : fallback.artworks,
    customFields: {
      ...fallback.customFields,
      ...docCustomFields,
    },
  };
}
