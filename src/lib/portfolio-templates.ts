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
        logo: true,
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
