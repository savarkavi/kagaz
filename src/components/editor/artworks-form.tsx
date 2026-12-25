"use client";

import { useEffect, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useForm, useStore } from "@tanstack/react-form";
import { useAction, useMutation } from "convex/react";
import {
  ChevronLeft,
  ChevronRight,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

function getArtworkKey(
  artwork: ArtworksFormValues["artworks"][number],
  index: number,
): string {
  return artwork.publicId ?? `${artwork.mediaUrl}::${index}`;
}

interface SortableArtworkTileProps {
  id: string;
  artwork: ArtworksFormValues["artworks"][number];
  index: number;
  onEdit: () => void;
}

function SortableArtworkTile({
  id,
  artwork,
  index,
  onEdit,
}: SortableArtworkTileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const thumbUrl =
    artwork.mediaType === "video"
      ? getVideoThumbnailUrl(artwork.mediaUrl, 320)
      : optimizeCloudinaryUrl(artwork.mediaUrl, 320);

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      {...attributes}
      {...listeners}
      onClick={onEdit}
      aria-label={`Edit or drag ${artwork.title || `Artwork ${index + 1}`}`}
      className={`relative aspect-square w-full touch-none overflow-hidden rounded-[8px] border bg-background text-left transition-shadow select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        isDragging
          ? "z-20 cursor-grabbing opacity-90 shadow-lg ring-2 ring-primary"
          : "cursor-grab hover:ring-2 hover:ring-primary/70"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={thumbUrl}
        alt={artwork.title || `Artwork ${index + 1}`}
        draggable={false}
        className="pointer-events-none size-full object-cover"
      />
      <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-background/90 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold">
        {String(index + 1).padStart(2, "0")}
      </span>
      {artwork.mediaType === "video" && (
        <span
          aria-label="Video"
          className="pointer-events-none absolute top-1.5 right-1.5 inline-flex items-center justify-center rounded bg-background/90 p-1 text-foreground"
        >
          <Film aria-hidden="true" className="size-3" />
        </span>
      )}
      {(artwork.title || artwork.category) && (
        <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-1.5 pt-4 pb-1.5">
          <span className="block truncate text-[10px] leading-tight font-medium text-white">
            {artwork.title || artwork.category}
          </span>
        </span>
      )}
    </button>
  );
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
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const getUploadSignature = useAction(api.cloudinary.getUploadSignature);
  const updateArtworks = useMutation(api.portfolios.updateArtworks);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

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

          const activeArtwork =
            editingIndex !== null &&
            editingIndex >= 0 &&
            editingIndex < artworks.length
              ? artworks[editingIndex]
              : null;

          return (
            <>
              <div>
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
                  aria-disabled={isUploading || artworks.length >= MAX_ARTWORKS}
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
                  className={`flex flex-col items-center justify-center rounded-[12px] border border-dashed px-4 py-5 text-center transition-colors ${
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
                    <div className="flex w-full max-w-xs flex-col items-center gap-2">
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin text-primary"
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
                      <span className="mb-2 flex size-8 items-center justify-center rounded-full border bg-background text-muted-foreground">
                        <Upload aria-hidden="true" className="size-4" />
                      </span>
                      <p className="text-sm font-medium">
                        {artworks.length >= MAX_ARTWORKS
                          ? "Artwork limit reached"
                          : "Upload Artworks"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {supportsVideo
                          ? "Click or drag & drop images (10 MB) or videos (25 MB)"
                          : "Click or drag & drop images (max 10 MB)"}
                      </p>
                    </>
                  )}
                </div>

                {arrayInvalid && (
                  <div className="mt-2">
                    <FieldError errors={arrayField.state.meta.errors} />
                  </div>
                )}
              </div>

              <Card>
                <CardHeader className="border-b">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle>Your Artworks</CardTitle>
                      <CardDescription className="mt-1">
                        Drag thumbnails to reorder, or click one to edit
                        details.
                      </CardDescription>
                    </div>
                    <span className="shrink-0 rounded-full border bg-muted/40 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {artworks.length} / {MAX_ARTWORKS}
                    </span>
                  </div>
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
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event: DragEndEvent) => {
                        const { active, over } = event;
                        if (!over || active.id === over.id) return;

                        const itemIds = artworks.map((item, idx) =>
                          getArtworkKey(item, idx),
                        );
                        const oldIndex = itemIds.indexOf(String(active.id));
                        const newIndex = itemIds.indexOf(String(over.id));

                        if (oldIndex !== -1 && newIndex !== -1) {
                          arrayField.moveValue(oldIndex, newIndex);
                        }
                      }}
                    >
                      <SortableContext
                        items={artworks.map((item, idx) =>
                          getArtworkKey(item, idx),
                        )}
                        strategy={rectSortingStrategy}
                      >
                        <div className="grid grid-cols-3 gap-2.5">
                          {artworks.map((artwork, index) => {
                            const id = getArtworkKey(artwork, index);

                            return (
                              <SortableArtworkTile
                                key={id}
                                id={id}
                                artwork={artwork}
                                index={index}
                                onEdit={() => setEditingIndex(index)}
                              />
                            );
                          })}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}
                </CardContent>
              </Card>

              <Dialog
                open={activeArtwork !== null}
                onOpenChange={(open) => {
                  if (!open) setEditingIndex(null);
                }}
              >
                <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-[16px] p-6 sm:max-w-md">
                  {activeArtwork && editingIndex !== null && (
                    <>
                      <DialogHeader className="mb-4 border-b pb-4 pr-8">
                        <div className="flex items-center justify-between gap-2">
                          <DialogTitle className="text-base font-semibold">
                            Artwork #{String(editingIndex + 1).padStart(2, "0")}
                          </DialogTitle>
                          {artworks.length > 1 && (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                disabled={editingIndex === 0}
                                aria-label="Previous artwork"
                                title="Previous artwork"
                                onClick={() =>
                                  setEditingIndex(editingIndex - 1)
                                }
                                className="rounded-md"
                              >
                                <ChevronLeft
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                disabled={editingIndex === artworks.length - 1}
                                aria-label="Next artwork"
                                title="Next artwork"
                                onClick={() =>
                                  setEditingIndex(editingIndex + 1)
                                }
                                className="rounded-md"
                              >
                                <ChevronRight
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              </Button>
                            </div>
                          )}
                        </div>
                        <DialogDescription className="text-xs">
                          Leave project / category blank to show only under
                          &ldquo;All&rdquo;.
                        </DialogDescription>
                      </DialogHeader>

                      <div className="flex flex-col gap-4">
                        <div className="relative aspect-video w-full overflow-hidden rounded-[10px] border bg-[#111111]">
                          {activeArtwork.mediaType === "video" ? (
                            <video
                              key={activeArtwork.mediaUrl}
                              src={activeArtwork.mediaUrl}
                              poster={getVideoThumbnailUrl(
                                activeArtwork.mediaUrl,
                                800,
                              )}
                              controls
                              playsInline
                              className="size-full object-contain"
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={activeArtwork.mediaUrl}
                              src={optimizeCloudinaryUrl(
                                activeArtwork.mediaUrl,
                                800,
                              )}
                              alt={
                                activeArtwork.title ||
                                `Artwork ${editingIndex + 1}`
                              }
                              className="size-full object-contain"
                            />
                          )}
                        </div>

                        {hasMetadataFields && (
                          <div className="flex flex-col gap-3">
                            {features.title && (
                              <form.Field
                                key={`title-${editingIndex}`}
                                name={`artworks[${editingIndex}].title`}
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
                                          field.handleChange(event.target.value)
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
                                key={`category-${editingIndex}`}
                                name={`artworks[${editingIndex}].category`}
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
                                          field.handleChange(event.target.value)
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
                                key={`category-fixed-${editingIndex}`}
                                name={`artworks[${editingIndex}].category`}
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
                                          field.handleChange(event.target.value)
                                        }
                                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                      >
                                        <option value="">None</option>
                                        {options.map((option) => (
                                          <option key={option} value={option}>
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
                                key={`info-${editingIndex}`}
                                name={`artworks[${editingIndex}].info`}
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
                                          field.handleChange(event.target.value)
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
                      </div>

                      <Separator className="my-4" />

                      <DialogFooter className="flex-row items-center justify-between sm:justify-between">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            const indexToRemove = editingIndex;
                            setEditingIndex(null);
                            arrayField.removeValue(indexToRemove);
                          }}
                          className="h-9 rounded-lg px-3 text-xs"
                        >
                          <Trash2 aria-hidden="true" className="size-3.5" />
                          Remove
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setEditingIndex(null)}
                          className="h-9 rounded-lg px-4 text-xs font-semibold"
                        >
                          Done
                        </Button>
                      </DialogFooter>
                    </>
                  )}
                </DialogContent>
              </Dialog>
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
                onClick={() => {
                  setEditingIndex(null);
                  form.reset();
                }}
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
