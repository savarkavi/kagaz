import type { PortfolioData } from "@/types/portfolio";
import type { Doc } from "../../convex/_generated/dataModel";

function getRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export type PortfolioSource = Omit<
  Doc<"portfolios">,
  "userId" | "isPublished"
>;

export function toPortfolioData(
  doc: PortfolioSource,
  fallback: PortfolioData,
  options: { useFallbackForOptional?: boolean } = {},
): PortfolioData {
  const { useFallbackForOptional = true } = options;
  const docCustomFields = getRecord(doc.customFields);

  return {
    artistName: doc.artistName || fallback.artistName,
    artistRole: doc.artistRole || fallback.artistRole,
    artistEmail: doc.artistEmail || fallback.artistEmail,
    artistBio: doc.artistBio || fallback.artistBio,
    artistPortrait: doc.artistPortrait?.url || fallback.artistPortrait,
    artistLocation: doc.artistLocation || fallback.artistLocation,
    artistLogo: doc.artistLogo?.url || fallback.artistLogo,
    artistSocials:
      doc.artistSocials && doc.artistSocials.length > 0
        ? doc.artistSocials
        : useFallbackForOptional
          ? fallback.artistSocials
          : [],
    artworks: doc.artworks.length > 0 ? doc.artworks : fallback.artworks,
    customFields: {
      ...fallback.customFields,
      ...docCustomFields,
    },
  };
}
