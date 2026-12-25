export type UploadKind = "artwork" | "portrait" | "logo";

export interface CloudinarySignature {
  signature: string;
  timestamp: number;
  folder: string;
  publicId: string;
  overwrite: boolean;
  cloudName: string;
  apiKey: string;
}

export interface UploadedMedia {
  url: string;
  publicId: string;
  mediaType: "image" | "video";
}

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export function validateMediaFile(
  file: File,
  kind: UploadKind,
  allowedMediaTypes: readonly ("image" | "video")[] = ["image", "video"],
): "image" | "video" {
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");

  if (kind !== "artwork") {
    if (!isImage) {
      throw new Error("Only image files are allowed here.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error("Image must be under 10 MB.");
    }
    return "image";
  }

  const allowImages = allowedMediaTypes.includes("image");
  const allowVideos = allowedMediaTypes.includes("video");

  if (isImage && !allowImages) {
    throw new Error("This template does not accept image files.");
  }

  if (isVideo && !allowVideos) {
    throw new Error("This template only accepts image files.");
  }

  if (!isImage && !isVideo) {
    throw new Error(
      allowVideos
        ? "Please select an image or video file."
        : "Please select an image file.",
    );
  }

  if (isImage && file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be under 10 MB.");
  }

  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    throw new Error("Video must be under 25 MB.");
  }

  return isVideo ? "video" : "image";
}

export function uploadToCloudinary(
  file: File,
  sig: CloudinarySignature,
  options: {
    kind: UploadKind;
    allowedMediaTypes?: readonly ("image" | "video")[];
    onProgress?: (percent: number) => void;
  },
): Promise<UploadedMedia> {
  const resourceType = validateMediaFile(
    file,
    options.kind,
    options.allowedMediaTypes,
  );

  const formData = new FormData();
  // Envelope fields (NOT included in signature)
  formData.append("file", file);
  formData.append("api_key", sig.apiKey);
  formData.append("signature", sig.signature);
  // Signed fields (must match convex/cloudinary.ts exactly)
  formData.append("folder", sig.folder);
  formData.append("public_id", sig.publicId);
  formData.append("overwrite", String(sig.overwrite));
  formData.append("timestamp", String(sig.timestamp));

  const endpoint = `https://api.cloudinary.com/v1_1/${sig.cloudName}/${resourceType}/upload`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const res = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            url: res.secure_url,
            publicId: res.public_id,
            mediaType: resourceType,
          });
        } else {
          reject(new Error(res.error?.message ?? "Cloudinary upload failed."));
        }
      } catch {
        reject(new Error("Invalid response from Cloudinary."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

export function optimizeCloudinaryUrl(url: string, width: number): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/upload/")) {
    return url;
  }
  if (url.includes("/upload/f_auto")) {
    return url;
  }
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
}

export function getVideoThumbnailUrl(url: string, width = 800): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/video/upload/")) {
    return url;
  }
  return url
    .replace("/video/upload/", `/video/upload/f_auto,q_auto,w_${width},so_0/`)
    .replace(/\.[a-zA-Z0-9]+$/, ".jpg");
}

export function getCloudinaryLqipUrl(url: string): string | null {
  if (!url.includes("res.cloudinary.com")) {
    return null;
  }
  if (url.includes("/video/upload/")) {
    return url
      .replace("/video/upload/", "/video/upload/f_auto,q_auto:low,w_40,so_0/")
      .replace(/\.[a-zA-Z0-9]+$/, ".jpg");
  }
  if (url.includes("/image/upload/") || url.includes("/upload/")) {
    return url.replace("/upload/", "/upload/f_auto,q_auto:low,w_40/");
  }
  return null;
}
