export const TEMPLATE_IDS = ["template-one"] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type ArtworkCategoryConfig =
  | { mode: "none" }
  | { mode: "freeform" }
  | { mode: "fixed"; options: readonly string[] };

export interface ProfileFeatures {
  role: boolean;
  location: boolean;
  email: boolean;
  bio: boolean;
  portrait: boolean;
  logo: boolean;
  socials: boolean;
}

export interface ArtworksFeatures {
  mediaTypes: readonly ("image" | "video")[];
  title: boolean;
  info: boolean;
  categories: ArtworkCategoryConfig;
}

export interface TemplateFeatures {
  profile: ProfileFeatures;
  artworks: ArtworksFeatures;
}

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  features: TemplateFeatures;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "template-one",
    name: "Template One",
    tagline: "Editorial / Classic",
    features: {
      profile: {
        role: true,
        location: true,
        email: true,
        bio: true,
        portrait: true,
        logo: false,
        socials: true,
      },
      artworks: {
        mediaTypes: ["image", "video"],
        title: true,
        info: true,
        categories: { mode: "freeform" },
      },
    },
  },
];

export function isTemplateId(value: string): value is TemplateId {
  return (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function getTemplateMeta(templateId: string): TemplateMeta {
  return TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];
}

export interface PublishCheckPortfolio {
  templateId: string;
  artistName: string;
  artistRole?: string;
  artistLocation?: string;
  artistEmail?: string;
  artistBio?: string;
  artistPortrait?: { url: string };
  artistLogo?: { url: string };
  artistSocials?: Array<{ platform: string; url: string }>;
  artworks: Array<unknown>;
}

export function getMissingPublishFields(
  portfolio: PublishCheckPortfolio,
): string[] {
  const { profile } = getTemplateMeta(portfolio.templateId).features;
  const missing: string[] = [];

  if (!portfolio.artistName.trim()) missing.push("Artist Name");
  if (profile.role && !portfolio.artistRole?.trim()) missing.push("Role");
  if (profile.location && !portfolio.artistLocation?.trim()) {
    missing.push("Location");
  }
  if (profile.email && !portfolio.artistEmail?.trim()) {
    missing.push("Contact Email");
  }
  if (profile.bio && !portfolio.artistBio?.trim()) missing.push("Bio");
  if (profile.portrait && !portfolio.artistPortrait?.url) {
    missing.push("Portrait");
  }
  if (profile.logo && !portfolio.artistLogo?.url) missing.push("Logo");
  if (
    profile.socials &&
    (!portfolio.artistSocials || portfolio.artistSocials.length === 0)
  ) {
    missing.push("Social Links");
  }
  if (portfolio.artworks.length === 0) missing.push("At least 1 artwork");

  return missing;
}
