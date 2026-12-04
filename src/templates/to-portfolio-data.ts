import type {
  PortfolioData,
  SocialLink,
  SocialPlatform,
} from "@/types/portfolio";
import type { Doc } from "../../convex/_generated/dataModel";

const VALID_PLATFORMS = new Set<SocialPlatform>([
  "instagram",
  "twitter",
  "behance",
  "linkedin",
  "artstation",
  "youtube",
]);

function isValidPlatform(value: string): value is SocialPlatform {
  return VALID_PLATFORMS.has(value as SocialPlatform);
}

function getRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function getStringField(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const val = record[key];
  return typeof val === "string" && val.trim().length > 0 ? val : undefined;
}

export function toPortfolioData(
  doc: Doc<"portfolios">,
  fallback: PortfolioData,
): PortfolioData {
  const docCustomFields = getRecord(doc.customFields);

  const artistSocials: SocialLink[] = doc.artistSocials
    ? doc.artistSocials
        .map((s) => ({ platform: s.platform.toLowerCase(), url: s.url }))
        .filter((s): s is SocialLink => isValidPlatform(s.platform))
    : fallback.artistSocials;

  return {
    artistName: doc.artistName || fallback.artistName,
    artistRole: doc.artistRole || fallback.artistRole,
    artistEmail: doc.artistEmail || fallback.artistEmail,
    artistBio: doc.artistBio || fallback.artistBio,
    artistAvatar: doc.artistAvatar || fallback.artistAvatar,
    artistLocation:
      getStringField(docCustomFields, "artistLocation") ??
      fallback.artistLocation,
    artistLogo:
      getStringField(docCustomFields, "artistLogo") ?? fallback.artistLogo,
    artistSocials,
    artworks: doc.artworks.length > 0 ? doc.artworks : fallback.artworks,
    customFields: {
      ...fallback.customFields,
      ...docCustomFields,
    },
  };
}
