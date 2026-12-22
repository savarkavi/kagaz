import { ConvexError, v } from "convex/values";
import { mutation, MutationCtx, query, QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./users";
import {
  artistProfileSchema,
  artworksUpdateSchema,
  createPortfolioSchema,
  portfolioSettingsSchema,
  slugSchema,
} from "../src/lib/form-validations";
import { getMissingPublishFields } from "../src/lib/portfolio-templates";
import { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import {
  artistLogoValidator,
  artistPortraitValidator,
  artworkValidator,
  socialLinkValidator,
} from "./schema";

async function requireOwnedPortfolio(
  ctx: QueryCtx | MutationCtx,
  portfolioId: Id<"portfolios">,
) {
  const { user } = await getCurrentUser(ctx);

  if (!user) {
    throw new ConvexError({ message: "User not found in database." });
  }

  const portfolio = await ctx.db.get("portfolios", portfolioId);

  if (!portfolio || portfolio.userId !== user._id) {
    throw new ConvexError({ message: "Portfolio not found." });
  }

  return { user, portfolio };
}

export const createPortfolio = mutation({
  args: {
    title: v.string(),
    slug: v.string(),
    templateId: v.string(),
  },

  handler: async (ctx, args) => {
    const { user } = await getCurrentUser(ctx);

    if (!user) {
      throw new ConvexError({ message: "User not found in database." });
    }

    const parsed = createPortfolioSchema.safeParse(args);

    if (!parsed.success) {
      throw new ConvexError({
        message: parsed.error.issues[0]?.message ?? "Invalid input.",
      });
    }

    const { title, slug, templateId } = parsed.data;

    const existingSlug = await ctx.db
      .query("portfolios")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();

    if (existingSlug) {
      throw new ConvexError({
        message: "This URL slug is already taken. Try another one!",
      });
    }

    return await ctx.db.insert("portfolios", {
      userId: user._id,
      templateId: templateId,
      title: title,
      slug: slug,
      isPublished: false,
      artistName: user.name,
      artworks: [],
    });
  },
});

export const getMyPortfolios = query({
  args: {},
  handler: async (ctx) => {
    const { user } = await getCurrentUser(ctx);

    if (!user) {
      throw new ConvexError({ message: "User not found in database." });
    }

    return await ctx.db
      .query("portfolios")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const getPortfolioById = query({
  args: { portfolioId: v.string() },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUser(ctx);

    if (!user) {
      throw new ConvexError({ message: "User not found in database." });
    }

    const normalizedId = ctx.db.normalizeId("portfolios", args.portfolioId);

    if (!normalizedId) {
      return null;
    }

    const portfolio = await ctx.db.get("portfolios", normalizedId);

    if (!portfolio || portfolio.userId !== user._id) {
      return null;
    }

    return portfolio;
  },
});

export const getPublicPortfolioBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const parsed = slugSchema.safeParse(args.slug);

    if (!parsed.success) {
      return null;
    }

    const portfolio = await ctx.db
      .query("portfolios")
      .withIndex("by_slug", (q) => q.eq("slug", parsed.data))
      .unique();

    if (!portfolio || !portfolio.isPublished) {
      return null;
    }

    return portfolio;
  },
});

export const updatePortfolioSettings = mutation({
  args: {
    portfolioId: v.id("portfolios"),
    title: v.string(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const { portfolio } = await requireOwnedPortfolio(ctx, args.portfolioId);

    const parsed = portfolioSettingsSchema.safeParse({
      title: args.title,
      slug: args.slug,
    });

    if (!parsed.success) {
      throw new ConvexError({
        message: parsed.error.issues[0]?.message ?? "Invalid settings.",
      });
    }

    const { title, slug } = parsed.data;

    if (slug !== portfolio.slug) {
      const existingSlug = await ctx.db
        .query("portfolios")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();

      if (existingSlug) {
        throw new ConvexError({
          message: "This URL slug is already taken. Try another one!",
        });
      }
    }

    await ctx.db.patch("portfolios", portfolio._id, {
      title,
      slug,
    });

    return null;
  },
});

export const togglePublish = mutation({
  args: {
    portfolioId: v.id("portfolios"),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { portfolio } = await requireOwnedPortfolio(ctx, args.portfolioId);

    if (args.isPublished) {
      const missingFields = getMissingPublishFields(portfolio);
      if (missingFields.length > 0) {
        throw new ConvexError({
          message: `Complete all required fields before publishing: ${missingFields.join(", ")}.`,
        });
      }
    }

    await ctx.db.patch("portfolios", portfolio._id, {
      isPublished: args.isPublished,
    });

    return { isPublished: args.isPublished };
  },
});

export const deletePortfolio = mutation({
  args: {
    portfolioId: v.id("portfolios"),
  },
  handler: async (ctx, args) => {
    const { portfolio } = await requireOwnedPortfolio(ctx, args.portfolioId);

    const assetsToDelete: Array<{
      publicId: string;
      resourceType: "image" | "video";
    }> = [];

    if (portfolio.artistPortrait?.publicId) {
      assetsToDelete.push({
        publicId: portfolio.artistPortrait.publicId,
        resourceType: "image",
      });
    }

    if (portfolio.artistLogo?.publicId) {
      assetsToDelete.push({
        publicId: portfolio.artistLogo.publicId,
        resourceType: "image",
      });
    }

    for (const artwork of portfolio.artworks) {
      if (artwork.publicId) {
        assetsToDelete.push({
          publicId: artwork.publicId,
          resourceType: artwork.mediaType,
        });
      }
    }

    await ctx.db.delete("portfolios", portfolio._id);

    if (assetsToDelete.length > 0) {
      await ctx.scheduler.runAfter(0, internal.cloudinary.deleteAssets, {
        assets: assetsToDelete,
      });
    }

    return null;
  },
});

const emptyToUndefined = (value: string) =>
  value.length > 0 ? value : undefined;

export const updateArtistProfile = mutation({
  args: {
    portfolioId: v.id("portfolios"),
    artistName: v.string(),
    artistRole: v.optional(v.string()),
    artistLocation: v.optional(v.string()),
    artistEmail: v.optional(v.string()),
    artistBio: v.optional(v.string()),
    artistPortrait: v.optional(artistPortraitValidator),
    artistLogo: v.optional(artistLogoValidator),
    artistSocials: v.optional(v.array(socialLinkValidator)),
  },
  handler: async (ctx, args) => {
    const { portfolio } = await requireOwnedPortfolio(ctx, args.portfolioId);

    const parsed = artistProfileSchema.safeParse({
      artistName: args.artistName,
      artistRole: args.artistRole ?? "",
      artistLocation: args.artistLocation ?? "",
      artistEmail: args.artistEmail ?? "",
      artistBio: args.artistBio ?? "",
      artistPortrait: args.artistPortrait ?? { url: "" },
      artistLogo: args.artistLogo ?? { url: "" },
      artistSocials: args.artistSocials ?? [],
    });

    if (!parsed.success) {
      throw new ConvexError({
        message: parsed.error.issues[0]?.message ?? "Invalid artist profile.",
      });
    }

    const data = parsed.data;

    const nextPortrait = data.artistPortrait.url
      ? {
          url: data.artistPortrait.url,
          publicId: emptyToUndefined(data.artistPortrait.publicId ?? ""),
        }
      : undefined;

    const nextLogo = data.artistLogo.url
      ? {
          url: data.artistLogo.url,
          publicId: emptyToUndefined(data.artistLogo.publicId ?? ""),
        }
      : undefined;

    const removedAssets: Array<{
      publicId: string;
      resourceType: "image" | "video";
    }> = [];

    if (
      portfolio.artistPortrait?.publicId &&
      portfolio.artistPortrait.publicId !== nextPortrait?.publicId
    ) {
      removedAssets.push({
        publicId: portfolio.artistPortrait.publicId,
        resourceType: "image",
      });
    }

    if (
      portfolio.artistLogo?.publicId &&
      portfolio.artistLogo.publicId !== nextLogo?.publicId
    ) {
      removedAssets.push({
        publicId: portfolio.artistLogo.publicId,
        resourceType: "image",
      });
    }

    const nextProfilePatch = {
      artistName: data.artistName,
      artistRole: emptyToUndefined(data.artistRole),
      artistLocation: emptyToUndefined(data.artistLocation),
      artistEmail: emptyToUndefined(data.artistEmail),
      artistBio: emptyToUndefined(data.artistBio),
      artistPortrait: nextPortrait,
      artistLogo: nextLogo,
      artistSocials:
        data.artistSocials.length > 0 ? data.artistSocials : undefined,
    };

    const shouldUnpublish =
      portfolio.isPublished &&
      getMissingPublishFields({
        ...portfolio,
        ...nextProfilePatch,
      }).length > 0;

    await ctx.db.patch("portfolios", portfolio._id, {
      ...nextProfilePatch,
      ...(shouldUnpublish ? { isPublished: false } : {}),
    });

    if (removedAssets.length > 0) {
      await ctx.scheduler.runAfter(0, internal.cloudinary.deleteAssets, {
        assets: removedAssets,
      });
    }

    return null;
  },
});

export const updateArtworks = mutation({
  args: {
    portfolioId: v.id("portfolios"),
    artworks: v.array(artworkValidator),
  },
  handler: async (ctx, args) => {
    const { portfolio } = await requireOwnedPortfolio(ctx, args.portfolioId);

    const parsed = artworksUpdateSchema.safeParse({
      artworks: args.artworks.map((a) => ({
        mediaUrl: a.mediaUrl,
        mediaType: a.mediaType,
        publicId: a.publicId,
        title: a.title ?? "",
        info: a.info ?? "",
        category: a.category ?? "",
      })),
    });

    if (!parsed.success) {
      throw new ConvexError({
        message: parsed.error.issues[0]?.message ?? "Invalid artworks data.",
      });
    }

    const cleanedArtworks = parsed.data.artworks.map((a) => ({
      mediaUrl: a.mediaUrl,
      mediaType: a.mediaType,
      publicId: a.publicId ? emptyToUndefined(a.publicId) : undefined,
      title: emptyToUndefined(a.title),
      info: emptyToUndefined(a.info),
      category: emptyToUndefined(a.category),
    }));

    const nextPublicIds = new Set(
      cleanedArtworks
        .map((a) => a.publicId)
        .filter((id): id is string => Boolean(id)),
    );

    const removedAssets = portfolio.artworks
      .filter((old) => old.publicId && !nextPublicIds.has(old.publicId))
      .map((old) => ({
        publicId: old.publicId!,
        resourceType: old.mediaType,
      }));

    const shouldUnpublish =
      portfolio.isPublished &&
      getMissingPublishFields({
        ...portfolio,
        artworks: cleanedArtworks,
      }).length > 0;

    await ctx.db.patch("portfolios", portfolio._id, {
      artworks: cleanedArtworks,
      ...(shouldUnpublish ? { isPublished: false } : {}),
    });

    if (removedAssets.length > 0) {
      await ctx.scheduler.runAfter(0, internal.cloudinary.deleteAssets, {
        assets: removedAssets,
      });
    }

    return null;
  },
});
