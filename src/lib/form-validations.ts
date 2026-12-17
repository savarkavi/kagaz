import * as z from "zod";
import { TEMPLATE_IDS } from "./portfolio-templates";

export const SOCIAL_PLATFORMS = [
  "instagram",
  "twitter",
  "behance",
  "linkedin",
  "artstation",
  "youtube",
] as const;

function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
export const socialLinkSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS, {
    error: "Please select a social platform.",
  }),
  url: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, "Please enter a valid http(s) URL."),
});

const RESERVED_SLUGS = new Set([
  "api",
  "dashboard",
  "editor",
  "preview",
  "sign-in",
  "sign-up",
  "templates",
]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters.")
  .max(30, "Slug must be under 30 characters.")
  .regex(
    /^[a-z0-9-]+$/,
    "Only lowercase letters, numbers, and hyphens (-) are allowed.",
  )
  .refine(
    (slug) => !RESERVED_SLUGS.has(slug),
    "This URL slug is reserved. Please choose another one.",
  );

export const createPortfolioSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(50, "Title must be under 50 characters."),
  slug: slugSchema,
  templateId: z.enum(TEMPLATE_IDS, {
    error: "Please select a starting template.",
  }),
});

export const portfolioSettingsSchema = createPortfolioSchema.pick({
  title: true,
  slug: true,
});

export const artistProfileSchema = z.object({
  artistName: z
    .string()
    .trim()
    .min(1, "Artist name is required.")
    .max(60, "Artist name must be under 60 characters."),
  artistRole: z.string().trim().max(80, "Role must be under 80 characters."),
  artistLocation: z
    .string()
    .trim()
    .max(80, "Location must be under 80 characters."),
  artistEmail: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || z.email().safeParse(val).success,
      "Please enter a valid email address.",
    ),
  artistBio: z.string().trim().max(2000, "Bio must be under 2000 characters."),
  artistPortrait: z.object({
    url: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || isSafeHttpUrl(val),
        "Portrait must be a valid http(s) URL.",
      ),
    publicId: z.string().trim().optional(),
  }),
  artistLogo: z.object({
    url: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || isSafeHttpUrl(val),
        "Logo must be a valid http(s) URL.",
      ),
    publicId: z.string().trim().optional(),
  }),
  artistSocials: z
    .array(socialLinkSchema)
    .max(6, "You can add up to 6 social links.")
    .refine(
      (links) => new Set(links.map((l) => l.platform)).size === links.length,
      "Each social platform can only be added once.",
    ),
});

export const artworkSchema = z.object({
  mediaUrl: z
    .string()
    .trim()
    .refine(isSafeHttpUrl, "Artwork media must be a valid http(s) URL."),
  publicId: z.string().trim().optional(),
  mediaType: z.enum(["image", "video"]),
  title: z.string().trim().max(100, "Title must be under 100 characters."),
  info: z.string().trim().max(300, "Info must be under 300 characters."),
  category: z.string().trim().max(40, "Category must be under 40 characters."),
});

export const artworksUpdateSchema = z.object({
  artworks: z
    .array(artworkSchema)
    .max(50, "You can add up to 50 artworks per portfolio."),
});
