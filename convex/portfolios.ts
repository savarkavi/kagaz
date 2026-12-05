import { ConvexError, v } from "convex/values";
import { mutation, MutationCtx, query, QueryCtx } from "./_generated/server";
import { getCurrentUser } from "./users";
import {
  artistProfileSchema,
  createPortfolioSchema,
  portfolioSettingsSchema,
  slugSchema,
} from "../src/lib/form-validations";
import { Id } from "./_generated/dataModel";
import { socialLinkValidator } from "./schema";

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
      useArtworkCategories: false,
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
  args: { portfolioId: v.id("portfolios") },
  handler: async (ctx, args) => {
    const { user } = await getCurrentUser(ctx);

    if (!user) {
      throw new ConvexError({ message: "User not found in database." });
    }

    const portfolio = await ctx.db.get("portfolios", args.portfolioId);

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

    if (args.isPublished && !portfolio.artistName.trim()) {
      throw new ConvexError({
        message: "Add an artist name before publishing your portfolio.",
      });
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

    await ctx.db.delete("portfolios", portfolio._id);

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
    artistAvatar: v.optional(v.string()),
    artistLogo: v.optional(v.string()),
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
      artistAvatar: args.artistAvatar ?? "",
      artistLogo: args.artistLogo ?? "",
      artistSocials: args.artistSocials ?? [],
    });

    if (!parsed.success) {
      throw new ConvexError({
        message: parsed.error.issues[0]?.message ?? "Invalid artist profile.",
      });
    }

    const data = parsed.data;

    await ctx.db.patch("portfolios", portfolio._id, {
      artistName: data.artistName,
      artistRole: emptyToUndefined(data.artistRole),
      artistLocation: emptyToUndefined(data.artistLocation),
      artistEmail: emptyToUndefined(data.artistEmail),
      artistBio: emptyToUndefined(data.artistBio),
      artistAvatar: emptyToUndefined(data.artistAvatar),
      artistLogo: emptyToUndefined(data.artistLogo),
      artistSocials:
        data.artistSocials.length > 0 ? data.artistSocials : undefined,
    });

    return null;
  },
});
