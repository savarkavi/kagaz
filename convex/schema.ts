import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const socialPlatformValidator = v.union(
  v.literal("instagram"),
  v.literal("twitter"),
  v.literal("behance"),
  v.literal("linkedin"),
  v.literal("artstation"),
  v.literal("youtube"),
);

export const socialLinkValidator = v.object({
  platform: socialPlatformValidator,
  url: v.string(),
});

export const artworkValidator = v.object({
  mediaUrl: v.string(),
  mediaType: v.union(v.literal("image"), v.literal("video")),
  publicId: v.optional(v.string()),
  title: v.optional(v.string()),
  info: v.optional(v.string()),
  category: v.optional(v.string()),
});

export const artistPortraitValidator = v.object({
  url: v.string(),
  publicId: v.optional(v.string()),
});

export const artistLogoValidator = v.object({
  url: v.string(),
  publicId: v.optional(v.string()),
});

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    username: v.string(),
    email: v.string(),
    avatar: v.optional(v.string()),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_username", ["username"]),

  portfolios: defineTable({
    userId: v.id("users"),
    templateId: v.string(),
    title: v.string(),
    slug: v.string(),
    isPublished: v.boolean(),
    artistName: v.string(),
    artistRole: v.optional(v.string()),
    artistLocation: v.optional(v.string()),
    artistEmail: v.optional(v.string()),
    artistBio: v.optional(v.string()),
    artistPortrait: v.optional(artistPortraitValidator),
    artistLogo: v.optional(artistLogoValidator),
    artistSocials: v.optional(v.array(socialLinkValidator)),
    useArtworkCategories: v.boolean(),
    artworks: v.array(artworkValidator),
    customFields: v.optional(v.any()),
  })
    .index("by_userId", ["userId"])
    .index("by_slug", ["slug"]),
});
