export type SocialPlatform =
  "instagram" | "twitter" | "behance" | "linkedin" | "artstation" | "youtube";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface Artwork {
  mediaUrl: string;
  mediaType: "image" | "video";
  title?: string;
  info?: string;
  category?: string;
}

export interface PortfolioData {
  artistName: string;
  artistBio: string;
  artistPortrait: string;
  artistSocials: SocialLink[];
  artistLocation: string;
  artistRole: string;
  artistEmail: string;
  artistLogo?: string;
  artworks: Artwork[];
  customFields: Record<string, unknown>;
}

export interface TemplateProps {
  data: PortfolioData;
  basePath: string;
  subpage?: string;
  isPreview?: boolean;
}
