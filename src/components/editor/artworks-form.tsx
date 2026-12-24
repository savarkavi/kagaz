"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useStore } from "@tanstack/react-form";
import { useAction, useMutation } from "convex/react";
import {
  ArrowDown,
  ArrowUp,
  Film,
  Images,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import type * as z from "zod";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import {
  getVideoThumbnailUrl,
  optimizeCloudinaryUrl,
  uploadToCloudinary,
  validateMediaFile,
} from "@/lib/cloudinary";
import { artworksUpdateSchema } from "@/lib/form-validations";
import type { ArtworksFeatures } from "@/lib/portfolio-templates";
import { handleConvexError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";

const MAX_ARTWORKS = 50;

export type ArtworksFormValues = z.input<typeof artworksUpdateSchema>;

interface ArtworksFormProps {
  portfolio: Doc<"portfolios">;
  features: ArtworksFeatures;
  onDraftChange?: (draft: ArtworksFormValues) => void;
}

interface UploadProgressState {
  currentIndex: number;
  total: number;
  fileName: string;
  percent: number;
}

function getDefaultValues(portfolio: Doc<"portfolios">): ArtworksFormValues {
  return {
    artworks: portfolio.artworks.map((artwork) => ({
      mediaUrl: artwork.mediaUrl,
      mediaType: artwork.mediaType,
      publicId: artwork.publicId,
      title: artwork.title ?? "",
      info: artwork.info ?? "",
      category: artwork.category ?? "",
    })),
  };
}

export default function ArtworksForm({
  portfolio,
  features,
  onDraftChange,
}: ArtworksFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadState, setUploadState] = useState<UploadProgressState | null>(
    null,
  );

  const getUploadSignature = useAction(api.cloudinary.getUploadSignature);
  const updateArtworks = useMutation(api.portfolios.updateArtworks);

  const form = useForm({
    defaultValues: getDefaultValues(portfolio),
    validators: {
      onSubmit: artworksUpdateSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const values = artworksUpdateSchema.parse(value);

        await updateArtworks({
          portfolioId: portfolio._id,
          artworks: values.artworks.map((artwork) => ({
            mediaUrl: artwork.mediaUrl,
            mediaType: artwork.mediaType,
            publicId: artwork.publicId,
            title: artwork.title,
            info: artwork.info,
            category: artwork.category,
          })),
        });

        form.reset(values);

        toast.add({
          type: "success",
          description: "Artworks saved.",
        });
      } catch (error) {
        handleConvexError(error, "Unable to save artworks.");
      }
    },
  });

  const liveValues = useStore(form.store, (state) => state.values);

  useEffect(() => {
    onDraftChange?.(liveValues);
  }, [liveValues, onDraftChange]);

  const acceptAttr = features.mediaTypes.map((type) => `${type}/*`).join(",");

  const supportsVideo = features.mediaTypes.includes("video");

  const handleFiles = async (
    fileList: FileList | File[],
    pushArtwork: (artwork: ArtworksFormValues["artworks"][number]) => void,
    currentCount: number,
  ) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const remainingSlots = MAX_ARTWORKS - currentCount;
    if (remainingSlots <= 0) {
      toast.add({
        type: "error",
        description: `You can add up to ${MAX_ARTWORKS} artworks per portfolio.`,
      });
      return;
    }

    const validFiles: File[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      try {
        validateMediaFile(file, "artwork", features.mediaTypes);
        validFiles.push(file);
      } catch (error) {
        toast.add({
          type: "error",
          description: `${file.name}: ${
            error instanceof Error ? error.message : "Invalid file."
          }`,
        });
      }
    }

    if (files.length > remainingSlots) {
      toast.add({
        type: "info",
        description: `Only uploading the first ${remainingSlots} file(s) to stay within the ${MAX_ARTWORKS} artwork limit.`,
      });
    }

    if (validFiles.length === 0) return;

    let uploadedCount = 0;

    for (let i = 0; i < validFiles.length; i++) {
      const file = validFiles[i];
      setUploadState({
        currentIndex: i + 1,
        total: validFiles.length,
        fileName: file.name,
        percent: 0,
      });

      try {
        const signature = await getUploadSignature({
          portfolioId: portfolio._id,
          kind: "artwork",
        });

        const uploaded = await uploadToCloudinary(file, signature, {
          kind: "artwork",
          allowedMediaTypes: features.mediaTypes,
          onProgress: (percent) => {
            setUploadState({
              currentIndex: i + 1,
              total: validFiles.length,
              fileName: file.name,
              percent,
            });
          },
        });

        pushArtwork({
          mediaUrl: uploaded.url,
          mediaType: uploaded.mediaType,
          publicId: uploaded.publicId,
          title: "",
          info: "",
          category: "",
        });
        uploadedCount++;
      } catch (error) {
        if (error instanceof Error && !("data" in error)) {
          toast.add({
            type: "error",
            description: `${file.name}: ${error.message}`,
          });
        } else {
          handleConvexError(error, `Unable to upload ${file.name}.`);
        }
      }
    }

    setUploadState(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    if (uploadedCount > 0) {
      toast.add({
        type: "success",
        description: `${uploadedCount} ${
          uploadedCount === 1 ? "artwork" : "artworks"
        } uploaded. Click Save Changes to publish updates.`,
      });
    }
  };

  const isUploading = uploadState !== null;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="flex flex-col gap-6"
    >
      <form.Field name="artworks" mode="array">
        {(arrayField) => {
          const artworks = arrayField.state.value;
          const existingCategories = Array.from(
            new Set(
              artworks
                .map((item) => item.category.trim())
                .filter((cat) => cat.length > 0),
            ),
          );

          const hasMetadataFields =
            features.title ||
            features.info ||
            features.categories.mode !== "none";

          const arrayInvalid =
            arrayField.state.meta.isTouched && !arrayField.state.meta.isValid;

          return (
            <>
              <Card>
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Upload Artworks</CardTitle>
                      <CardDescription className="mt-1">
                        {supportsVideo
                          ? "Upload images (up to 10 MB) or videos (up to 25 MB). Drag and drop or browse."
                          : "Upload images (up to 10 MB). Drag and drop or browse."}
                      </CardDescription>
                    </div>
                    <span className="shrink-0 rounded-full border bg-muted/40 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {artworks.length} / {MAX_ARTWORKS}
                    </span>
                  </div>
                </CardHeader>

                <CardContent className="pt-6">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={acceptAttr}
                    multiple
                    disabled={isUploading || artworks.length >= MAX_ARTWORKS}
                    onChange={(event) => {
                      if (event.target.files) {
                        void handleFiles(
                          event.target.files,
                          arrayField.pushValue,
                          artworks.length,
                        );
                      }
                    }}
                    className="sr-only"
                  />

                  <div
                    role="button"
                    tabIndex={0}
                    aria-disabled={
                      isUploading || artworks.length >= MAX_ARTWORKS
                    }
                    onClick={() => {
                      if (!isUploading && artworks.length < MAX_ARTWORKS) {
                        fileInputRef.current?.click();
                      }
                    }}
                    onKeyDown={(event) => {
                      if (
                        (event.key === "Enter" || event.key === " ") &&
                        !isUploading &&
                        artworks.length < MAX_ARTWORKS
                      ) {
                        event.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      if (!isUploading && artworks.length < MAX_ARTWORKS) {
                        setIsDragging(true);
                      }
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(event) => {
                      event.preventDefault();
                      setIsDragging(false);
                      if (
                        !isUploading &&
                        artworks.length < MAX_ARTWORKS &&
                        event.dataTransfer.files.length > 0
                      ) {
                        void handleFiles(
                          event.dataTransfer.files,
                          arrayField.pushValue,
                          artworks.length,
                        );
                      }
                    }}
                    className={`flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
                      isDragging
                        ? "border-primary bg-primary/5"
                        : "border-muted-foreground/40 bg-muted/20 hover:border-primary/70 hover:bg-muted/30"
                    } ${
                      isUploading || artworks.length >= MAX_ARTWORKS
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer"
                    }`}
                  >
                    {uploadState ? (
                      <div className="flex w-full max-w-xs flex-col items-center gap-2.5">
                        <Loader2
                          aria-hidden="true"
                          className="size-5 animate-spin text-primary"
                        />
                        <p className="w-full truncate text-xs font-medium">
                          Uploading ({uploadState.currentIndex}/
                          {uploadState.total}): {uploadState.fileName}
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full bg-primary transition-all duration-150"
                            style={{ width: `${uploadState.percent}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {uploadState.percent}%
                        </span>
                      </div>
                    ) : (
                      <>
                        <span className="mb-3 flex size-10 items-center justify-center rounded-full border bg-background text-muted-foreground">
                          <Upload aria-hidden="true" className="size-4" />
                        </span>
                        <p className="text-sm font-medium">
                          {artworks.length >= MAX_ARTWORKS
                            ? "Artwork limit reached"
                            : "Click to upload or drag & drop"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {supportsVideo
                            ? "JPG, PNG, WebP (10 MB) · MP4, WebM, MOV (25 MB)"
                            : "JPG, PNG, WebP (max 10 MB per file)"}
                        </p>
                      </>
                    )}
                  </div>

                  {arrayInvalid && (
                    <div className="mt-3">
                      <FieldError errors={arrayField.state.meta.errors} />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b">
                  <CardTitle>Your Artworks</CardTitle>
                  <CardDescription>
                    Reorder works with the arrows or edit details. Leave
                    project / category blank to show a work only under
                    &ldquo;All&rdquo;.
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-6">
                  {features.categories.mode === "freeform" &&
                    existingCategories.length > 0 && (
                      <datalist id="portfolio-artwork-categories">
                        {existingCategories.map((cat) => (
                          <option key={cat} value={cat} />
                        ))}
                      </datalist>
                    )}

                  {artworks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center text-muted-foreground">
                      <Images
                        aria-hidden="true"
                        className="mb-3 size-7 opacity-40"
                      />
                      <p className="text-sm font-medium text-foreground">
                        No artworks yet
                      </p>
                      <p className="mt-1 text-xs">
                        Upload your first piece above to populate your
                        portfolio.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {artworks.map((artwork, index) => {
                        const thumbUrl =
                          artwork.mediaType === "video"
                            ? getVideoThumbnailUrl(artwork.mediaUrl, 400)
                            : optimizeCloudinaryUrl(artwork.mediaUrl, 400);

                        return (
                          <div
                            key={
                              artwork.publicId ?? `${artwork.mediaUrl}-${index}`
                            }
                            className="flex flex-col gap-3 rounded-[10px] border bg-muted/20 p-3.5"
                          >
                            <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-[10px] border bg-background">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={thumbUrl}
                                alt={artwork.title || `Artwork ${index + 1}`}
                                className="size-full object-cover"
                              />
                              <span className="absolute top-2 left-2 rounded bg-background/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              {artwork.mediaType === "video" && (
                                <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded bg-background/90 px-1.5 py-0.5 font-mono text-[10px] font-medium">
                                  <Film aria-hidden="true" className="size-3" />
                                  Video
                                </span>
                              )}
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                              {hasMetadataFields && (
                                <div className="flex flex-col gap-3">
                                  {features.title && (
                                    <form.Field
                                      name={`artworks[${index}].title`}
                                    >
                                      {(field) => {
                                        const isInvalid =
                                          field.state.meta.isTouched &&
                                          !field.state.meta.isValid;

                                        return (
                                          <Field
                                            data-invalid={isInvalid}
                                            className="gap-1"
                                          >
                                            <FieldLabel
                                              htmlFor={field.name}
                                              className="text-xs"
                                            >
                                              Title{" "}
                                              <span className="font-normal text-muted-foreground">
                                                (optional)
                                              </span>
                                            </FieldLabel>
                                            <Input
                                              id={field.name}
                                              name={field.name}
                                              value={field.state.value}
                                              onBlur={field.handleBlur}
                                              onChange={(event) =>
                                                field.handleChange(
                                                  event.target.value,
                                                )
                                              }
                                              aria-invalid={isInvalid}
                                              placeholder="e.g. The Great Wave"
                                              className="h-9 rounded-lg bg-background px-3 text-sm"
                                            />
                                            {isInvalid && (
                                              <FieldError
                                                errors={field.state.meta.errors}
                                              />
                                            )}
                                          </Field>
                                        );
                                      }}
                                    </form.Field>
                                  )}

                                  {features.categories.mode === "freeform" && (
                                    <form.Field
                                      name={`artworks[${index}].category`}
                                    >
                                      {(field) => {
                                        const isInvalid =
                                          field.state.meta.isTouched &&
                                          !field.state.meta.isValid;

                                        return (
                                          <Field
                                            data-invalid={isInvalid}
                                            className="gap-1"
                                          >
                                            <FieldLabel
                                              htmlFor={field.name}
                                              className="text-xs"
                                            >
                                              Project / Category{" "}
                                              <span className="font-normal text-muted-foreground">
                                                (optional)
                                              </span>
                                            </FieldLabel>
                                            <Input
                                              id={field.name}
                                              name={field.name}
                                              list="portfolio-artwork-categories"
                                              value={field.state.value}
                                              onBlur={field.handleBlur}
                                              onChange={(event) =>
                                                field.handleChange(
                                                  event.target.value,
                                                )
                                              }
                                              aria-invalid={isInvalid}
                                              placeholder="e.g. paintings, Project Atlas"
                                              className="h-9 rounded-lg bg-background px-3 text-sm"
                                            />
                                            {isInvalid && (
                                              <FieldError
                                                errors={field.state.meta.errors}
                                              />
                                            )}
                                          </Field>
                                        );
                                      }}
                                    </form.Field>
                                  )}

                                  {features.categories.mode === "fixed" && (
                                    <form.Field
                                      name={`artworks[${index}].category`}
                                    >
                                      {(field) => {
                                        const options =
                                          features.categories.mode === "fixed"
                                            ? features.categories.options
                                            : [];

                                        return (
                                          <Field className="gap-1">
                                            <FieldLabel
                                              htmlFor={field.name}
                                              className="text-xs"
                                            >
                                              Project / Category{" "}
                                              <span className="font-normal text-muted-foreground">
                                                (optional)
                                              </span>
                                            </FieldLabel>
                                            <select
                                              id={field.name}
                                              name={field.name}
                                              value={field.state.value}
                                              onBlur={field.handleBlur}
                                              onChange={(event) =>
                                                field.handleChange(
                                                  event.target.value,
                                                )
                                              }
                                              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                            >
                                              <option value="">None</option>
                                              {options.map((option) => (
                                                <option
                                                  key={option}
                                                  value={option}
                                                >
                                                  {option}
                                                </option>
                                              ))}
                                            </select>
                                          </Field>
                                        );
                                      }}
                                    </form.Field>
                                  )}

                                  {features.info && (
                                    <form.Field
                                      name={`artworks[${index}].info`}
                                    >
                                      {(field) => {
                                        const isInvalid =
                                          field.state.meta.isTouched &&
                                          !field.state.meta.isValid;

                                        return (
                                          <Field
                                            data-invalid={isInvalid}
                                            className="gap-1"
                                          >
                                            <FieldLabel
                                              htmlFor={field.name}
                                              className="text-xs"
                                            >
                                              Info / Caption{" "}
                                              <span className="font-normal text-muted-foreground">
                                                (optional)
                                              </span>
                                            </FieldLabel>
                                            <Input
                                              id={field.name}
                                              name={field.name}
                                              value={field.state.value}
                                              onBlur={field.handleBlur}
                                              onChange={(event) =>
                                                field.handleChange(
                                                  event.target.value,
                                                )
                                              }
                                              aria-invalid={isInvalid}
                                              placeholder="e.g. Digital painting, 2026"
                                              className="h-9 rounded-lg bg-background px-3 text-sm"
                                            />
                                            {isInvalid && (
                                              <FieldError
                                                errors={field.state.meta.errors}
                                              />
                                            )}
                                          </Field>
                                        );
                                      }}
                                    </form.Field>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center justify-end gap-1.5 border-t pt-3">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-sm"
                                  disabled={index === 0}
                                  aria-label="Move artwork up"
                                  onClick={() =>
                                    arrayField.swapValues(index, index - 1)
                                  }
                                  className="rounded-lg"
                                >
                                  <ArrowUp
                                    aria-hidden="true"
                                    className="size-3.5"
                                  />
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="icon-sm"
                                  disabled={index === artworks.length - 1}
                                  aria-label="Move artwork down"
                                  onClick={() =>
                                    arrayField.swapValues(index, index + 1)
                                  }
                                  className="rounded-lg"
                                >
                                  <ArrowDown
                                    aria-hidden="true"
                                    className="size-3.5"
                                  />
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  aria-label="Remove artwork"
                                  onClick={() => arrayField.removeValue(index)}
                                  className="ml-1 h-8 rounded-lg px-2.5 text-xs"
                                >
                                  <Trash2
                                    aria-hidden="true"
                                    className="size-3.5"
                                  />
                                  Remove
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          );
        }}
      </form.Field>

      <Separator />

      <form.Subscribe selector={(state) => [state.isDirty, state.isSubmitting]}>
        {([isDirty, isSubmitting]) => (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              {isUploading
                ? "Wait for uploads to finish before saving."
                : isDirty
                  ? "You have unsaved artwork changes."
                  : "All artworks are saved."}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || isSubmitting || isUploading}
                onClick={() => form.reset()}
                className="h-9 rounded-lg px-4"
              >
                Reset
              </Button>
              <Button
                type="submit"
                disabled={!isDirty || isSubmitting || isUploading}
                className="h-9 rounded-lg px-4 font-semibold"
              >
                {isSubmitting && (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                )}
                {isSubmitting ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
