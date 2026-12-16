"use client";

import { useRef, useState } from "react";
import { useAction } from "convex/react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import {
  optimizeCloudinaryUrl,
  uploadToCloudinary,
  validateMediaFile,
} from "@/lib/cloudinary";
import { handleConvexError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export interface ImageFieldValue {
  url: string;
  publicId?: string;
}

interface ImageUploadFieldProps {
  portfolioId: Id<"portfolios">;
  kind: "portrait" | "logo";
  label: string;
  description: string;
  value: ImageFieldValue;
  onChange: (next: ImageFieldValue) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

export default function ImageUploadField({
  portfolioId,
  kind,
  label,
  description,
  value,
  onChange,
  onUploadingChange,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const getUploadSignature = useAction(api.cloudinary.getUploadSignature);

  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      validateMediaFile(file, kind);
    } catch (error) {
      toast.add({
        type: "error",
        description:
          error instanceof Error ? error.message : "Invalid image file.",
      });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    setProgress(0);
    onUploadingChange?.(true);

    try {
      const signature = await getUploadSignature({
        portfolioId,
        kind,
      });

      const uploaded = await uploadToCloudinary(file, signature, {
        kind,
        onProgress: setProgress,
      });

      onChange({
        url: uploaded.url,
        publicId: uploaded.publicId,
      });

      toast.add({
        type: "success",
        description: `${label} uploaded. Click Save Changes to apply.`,
      });
    } catch (error) {
      if (error instanceof Error && !("data" in error)) {
        toast.add({
          type: "error",
          description: error.message,
        });
      } else {
        handleConvexError(error, `Unable to upload ${label.toLowerCase()}.`);
      }
    } finally {
      setIsUploading(false);
      setProgress(0);
      onUploadingChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    onChange({ url: "", publicId: undefined });
  };

  const previewUrl = value.url ? optimizeCloudinaryUrl(value.url, 400) : "";

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
      <div>
        <p className="text-xs font-medium">{label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>

      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-lg border bg-background ${
          kind === "portrait" ? "aspect-4/3 w-full" : "h-32 w-full p-4"
        }`}
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={label}
            className={
              kind === "portrait"
                ? "size-full object-cover"
                : "max-h-full max-w-full object-contain"
            }
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
            <ImageIcon aria-hidden="true" className="size-6 opacity-50" />
            <span className="text-xs">No {label.toLowerCase()} uploaded</span>
          </div>
        )}

        {isUploading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 px-6 backdrop-blur-xs">
            <Loader2
              aria-hidden="true"
              className="size-5 animate-spin text-primary"
            />
            <div className="h-1.5 w-full max-w-44 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              Uploading {progress}%
            </span>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="sr-only"
      />

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="h-8 flex-1 rounded-lg text-xs"
        >
          <Upload aria-hidden="true" className="size-3.5" />
          {value.url ? `Replace ${label}` : `Upload ${label}`}
        </Button>

        {value.url && (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isUploading}
            onClick={handleRemove}
            aria-label={`Remove ${label}`}
            className="h-8 rounded-lg px-2.5 text-xs"
          >
            <Trash2 aria-hidden="true" className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
