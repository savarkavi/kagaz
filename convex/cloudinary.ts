import { ConvexError, v } from "convex/values";
import { action, internalAction } from "./_generated/server";
import { api } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";

async function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): Promise<string> {
  const paramString = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const data = new TextEncoder().encode(`${paramString}${apiSecret}`);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));

  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getCloudinaryEnv() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new ConvexError({
      message: "Cloudinary environment variables are not configured.",
    });
  }

  return { cloudName, apiKey, apiSecret };
}

export const getUploadSignature = action({
  args: {
    portfolioId: v.id("portfolios"),
    kind: v.union(
      v.literal("artwork"),
      v.literal("portrait"),
      v.literal("logo"),
    ),
  },
  returns: v.object({
    signature: v.string(),
    timestamp: v.number(),
    folder: v.string(),
    publicId: v.string(),
    overwrite: v.boolean(),
    cloudName: v.string(),
    apiKey: v.string(),
  }),
  handler: async (
    ctx,
    args,
  ): Promise<{
    signature: string;
    timestamp: number;
    folder: string;
    publicId: string;
    overwrite: boolean;
    cloudName: string;
    apiKey: string;
  }> => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new ConvexError({ message: "Not authenticated." });
    }

    const portfolio: Doc<"portfolios"> | null = await ctx.runQuery(
      api.portfolios.getPortfolioById,
      {
        portfolioId: args.portfolioId,
      },
    );

    if (!portfolio) {
      throw new ConvexError({ message: "Portfolio not found." });
    }

    const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();
    const timestamp = Math.floor(Date.now() / 1000);

    const folder = `kagaz/${portfolio.userId}/${portfolio._id}/${args.kind}`;
    const publicId = crypto.randomUUID();
    const overwrite = false;

    const signature = await signCloudinaryParams(
      {
        folder,
        overwrite: String(overwrite),
        public_id: publicId,
        timestamp,
      },
      apiSecret,
    );

    return {
      signature,
      timestamp,
      folder,
      publicId,
      overwrite,
      cloudName,
      apiKey,
    };
  },
});

export const deleteAssets = internalAction({
  args: {
    assets: v.array(
      v.object({
        publicId: v.string(),
        resourceType: v.union(v.literal("image"), v.literal("video")),
      }),
    ),
  },
  returns: v.null(),
  handler: async (_ctx, args) => {
    if (args.assets.length === 0) return null;

    const { cloudName, apiKey, apiSecret } = getCloudinaryEnv();

    await Promise.allSettled(
      args.assets.map(async ({ publicId, resourceType }) => {
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = await signCloudinaryParams(
          { public_id: publicId, timestamp },
          apiSecret,
        );

        const formData = new FormData();
        formData.append("public_id", publicId);
        formData.append("timestamp", String(timestamp));
        formData.append("api_key", apiKey);
        formData.append("signature", signature);

        const res = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
          { method: "POST", body: formData },
        );

        if (!res.ok) {
          const text = await res.text();
          console.error("Cloudinary delete failed:", publicId, text);
        }
      }),
    );

    return null;
  },
});
