"use client";

import { useEffect, useState } from "react";
import { useForm, useStore } from "@tanstack/react-form";
import { useMutation } from "convex/react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type * as z from "zod";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { artistProfileSchema, SOCIAL_PLATFORMS } from "@/lib/form-validations";
import type { ProfileFeatures } from "@/lib/portfolio-templates";
import type { SocialPlatform } from "@/types/portfolio";
import { handleConvexError } from "@/lib/utils";
import ImageUploadField from "@/components/editor/image-upload-field";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

export type ArtistProfileFormValues = z.input<typeof artistProfileSchema>;

const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  instagram: "Instagram",
  twitter: "Twitter / X",
  behance: "Behance",
  linkedin: "LinkedIn",
  artstation: "ArtStation",
  youtube: "YouTube",
};

interface ArtistProfileFormProps {
  portfolio: Doc<"portfolios">;
  features: ProfileFeatures;
  onDraftChange?: (draft: ArtistProfileFormValues) => void;
}

function getDefaultValues(
  portfolio: Doc<"portfolios">,
): ArtistProfileFormValues {
  return {
    artistName: portfolio.artistName,
    artistRole: portfolio.artistRole ?? "",
    artistLocation: portfolio.artistLocation ?? "",
    artistEmail: portfolio.artistEmail ?? "",
    artistBio: portfolio.artistBio ?? "",
    artistPortrait: {
      url: portfolio.artistPortrait?.url ?? "",
      publicId: portfolio.artistPortrait?.publicId,
    },
    artistLogo: {
      url: portfolio.artistLogo?.url ?? "",
      publicId: portfolio.artistLogo?.publicId,
    },
    artistSocials: portfolio.artistSocials ?? [],
  };
}

export default function ArtistProfileForm({
  portfolio,
  features,
  onDraftChange,
}: ArtistProfileFormProps) {
  const [activeUploads, setActiveUploads] = useState(0);
  const updateArtistProfile = useMutation(api.portfolios.updateArtistProfile);

  const handleUploadingChange = (uploading: boolean) => {
    setActiveUploads((count) => Math.max(0, count + (uploading ? 1 : -1)));
  };

  const form = useForm({
    defaultValues: getDefaultValues(portfolio),
    validators: {
      onSubmit: artistProfileSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const values = artistProfileSchema.parse(value);

        await updateArtistProfile({
          portfolioId: portfolio._id,
          artistName: values.artistName,
          artistRole: values.artistRole,
          artistLocation: values.artistLocation,
          artistEmail: values.artistEmail,
          artistBio: values.artistBio,
          artistPortrait: values.artistPortrait.url
            ? {
                url: values.artistPortrait.url,
                publicId: values.artistPortrait.publicId,
              }
            : undefined,
          artistLogo: values.artistLogo.url
            ? {
                url: values.artistLogo.url,
                publicId: values.artistLogo.publicId,
              }
            : undefined,
          artistSocials: values.artistSocials,
        });

        form.reset(values);

        toast.add({
          type: "success",
          description: "Artist profile saved.",
        });
      } catch (error) {
        handleConvexError(error, "Unable to save artist profile.");
      }
    },
  });

  const liveValues = useStore(form.store, (state) => state.values);

  useEffect(() => {
    onDraftChange?.(liveValues);
  }, [liveValues, onDraftChange]);

  const isUploadingMedia = activeUploads > 0;
  const hasAboutSection = features.email || features.bio || features.portrait;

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
      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Header &amp; Footer</CardTitle>
              <CardDescription className="mt-1">
                Shown across every page of your portfolio.
              </CardDescription>
            </div>
            <span className="shrink-0 rounded-full border bg-muted/40 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              Global
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-6">
          <FieldGroup className="gap-4">
            <div className="grid grid-cols-1 gap-4">
              <form.Field name="artistName">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid} className="gap-1.5">
                      <FieldLabel htmlFor={field.name} className="text-xs">
                        Artist Name <span className="text-destructive">*</span>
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
                        placeholder="e.g. Katsushika Hokusai"
                        className="h-10 rounded-lg bg-background px-3 text-sm"
                      />
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

              {features.role && (
                <form.Field name="artistRole">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;

                    return (
                      <Field data-invalid={isInvalid} className="gap-1.5">
                        <FieldLabel htmlFor={field.name} className="text-xs">
                          Role / Discipline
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
                          placeholder="e.g. Painter & Illustrator"
                          className="h-10 rounded-lg bg-background px-3 text-sm"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              )}

              {features.location && (
                <form.Field name="artistLocation">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;

                    return (
                      <Field data-invalid={isInvalid} className="gap-1.5">
                        <FieldLabel htmlFor={field.name} className="text-xs">
                          Location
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
                          placeholder="e.g. Tokyo, Japan"
                          className="h-10 rounded-lg bg-background px-3 text-sm"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              )}
            </div>

            {features.logo && (
              <form.Field name="artistLogo">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <div className="flex flex-col gap-1.5">
                      <ImageUploadField
                        portfolioId={portfolio._id}
                        kind="logo"
                        label="Logo"
                        description="Transparent PNG or SVG works best (max 10 MB)."
                        value={field.state.value}
                        onChange={(next) => field.handleChange(next)}
                        onUploadingChange={handleUploadingChange}
                      />
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </div>
                  );
                }}
              </form.Field>
            )}

            {features.socials && (
              <div className="flex flex-col gap-3">
                <div>
                  <p className="text-xs font-medium">
                    Social Links{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Add up to 6 social profiles (one per platform).
                  </p>
                </div>

                <form.Field name="artistSocials" mode="array">
                  {(arrayField) => {
                    const usedPlatforms = new Set(
                      arrayField.state.value.map((item) => item.platform),
                    );
                    const nextAvailablePlatform = SOCIAL_PLATFORMS.find(
                      (platform) => !usedPlatforms.has(platform),
                    );
                    const arrayInvalid =
                      arrayField.state.meta.isTouched &&
                      !arrayField.state.meta.isValid;

                    return (
                      <div className="flex flex-col gap-3">
                        {arrayField.state.value.length === 0 ? (
                          <p className="rounded-lg border border-dashed px-4 py-5 text-center text-xs text-muted-foreground">
                            No social links added yet.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-2.5">
                            {arrayField.state.value.map((_, index) => (
                              <div
                                key={index}
                                className="flex flex-col gap-2 rounded-lg border bg-muted/20 p-3 sm:flex-row sm:items-start"
                              >
                                <form.Field
                                  name={`artistSocials[${index}].platform`}
                                >
                                  {(platformField) => (
                                    <select
                                      aria-label="Social platform"
                                      value={platformField.state.value}
                                      onBlur={platformField.handleBlur}
                                      onChange={(event) =>
                                        platformField.handleChange(
                                          event.target.value as SocialPlatform,
                                        )
                                      }
                                      className="h-10 w-full shrink-0 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:w-40"
                                    >
                                      {SOCIAL_PLATFORMS.map((platform) => (
                                        <option
                                          key={platform}
                                          value={platform}
                                          disabled={
                                            usedPlatforms.has(platform) &&
                                            platform !==
                                              platformField.state.value
                                          }
                                        >
                                          {PLATFORM_LABELS[platform]}
                                        </option>
                                      ))}
                                    </select>
                                  )}
                                </form.Field>

                                <form.Field
                                  name={`artistSocials[${index}].url`}
                                >
                                  {(urlField) => {
                                    const isInvalid =
                                      urlField.state.meta.isTouched &&
                                      !urlField.state.meta.isValid;

                                    return (
                                      <div className="flex flex-1 flex-col gap-1">
                                        <Input
                                          type="url"
                                          aria-label="Social profile URL"
                                          value={urlField.state.value}
                                          onBlur={urlField.handleBlur}
                                          onChange={(event) =>
                                            urlField.handleChange(
                                              event.target.value,
                                            )
                                          }
                                          aria-invalid={isInvalid}
                                          placeholder="https://instagram.com/yourhandle"
                                          className="h-10 rounded-lg bg-background px-3 text-sm"
                                        />
                                        {isInvalid && (
                                          <FieldError
                                            errors={urlField.state.meta.errors}
                                          />
                                        )}
                                      </div>
                                    );
                                  }}
                                </form.Field>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Remove social link"
                                  onClick={() => arrayField.removeValue(index)}
                                  className="h-10 w-10 shrink-0 rounded-lg text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2
                                    aria-hidden="true"
                                    className="size-4"
                                  />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}

                        {arrayInvalid && (
                          <FieldError errors={arrayField.state.meta.errors} />
                        )}

                        <div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!nextAvailablePlatform}
                            onClick={() => {
                              if (!nextAvailablePlatform) return;
                              arrayField.pushValue({
                                platform: nextAvailablePlatform,
                                url: "",
                              });
                            }}
                            className="h-9 rounded-lg px-3.5 text-xs"
                          >
                            <Plus aria-hidden="true" className="size-3.5" />
                            Add Social Link
                          </Button>
                        </div>
                      </div>
                    );
                  }}
                </form.Field>
              </div>
            )}
          </FieldGroup>
        </CardContent>
      </Card>

      {hasAboutSection && (
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>About Page</CardTitle>
                <CardDescription className="mt-1">
                  Your bio, portrait, and direct contact email.
                </CardDescription>
              </div>
              <span className="shrink-0 rounded-full border bg-muted/40 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                /about
              </span>
            </div>
          </CardHeader>

          <CardContent className="pt-6">
            <FieldGroup className="gap-5">
              {features.email && (
                <form.Field name="artistEmail">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;

                    return (
                      <Field data-invalid={isInvalid} className="gap-1.5">
                        <FieldLabel htmlFor={field.name} className="text-xs">
                          Contact Email
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          type="email"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                          placeholder="studio@yourdomain.com"
                          className="h-10 rounded-lg bg-background px-3 text-sm"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              )}

              {features.bio && (
                <form.Field name="artistBio">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;

                    return (
                      <Field data-invalid={isInvalid} className="gap-1.5">
                        <div className="flex items-center justify-between">
                          <FieldLabel htmlFor={field.name} className="text-xs">
                            Bio
                          </FieldLabel>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {field.state.value.length} / 2000
                          </span>
                        </div>
                        <Textarea
                          id={field.name}
                          name={field.name}
                          rows={6}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                          placeholder="Write a short biography. Separate paragraphs with a blank line."
                        />
                        <FieldDescription className="text-xs">
                          Separate paragraphs with an empty line — templates
                          format each paragraph automatically.
                        </FieldDescription>
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                </form.Field>
              )}

              {features.portrait && (
                <form.Field name="artistPortrait">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid;

                    return (
                      <div className="flex flex-col gap-1.5">
                        <ImageUploadField
                          portfolioId={portfolio._id}
                          kind="portrait"
                          label="Portrait"
                          description="JPG, PNG, or WebP (max 10 MB)."
                          value={field.state.value}
                          onChange={(next) => field.handleChange(next)}
                          onUploadingChange={handleUploadingChange}
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </div>
                    );
                  }}
                </form.Field>
              )}
            </FieldGroup>
          </CardContent>
        </Card>
      )}

      <Separator />

      <form.Subscribe selector={(state) => [state.isDirty, state.isSubmitting]}>
        {([isDirty, isSubmitting]) => (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">
              {isUploadingMedia
                ? "Wait for image upload to finish before saving."
                : isDirty
                  ? "You have unsaved profile changes."
                  : "All profile changes are saved."}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!isDirty || isSubmitting || isUploadingMedia}
                onClick={() => form.reset()}
                className="h-9 rounded-lg px-4"
              >
                Reset
              </Button>
              <Button
                type="submit"
                disabled={!isDirty || isSubmitting || isUploadingMedia}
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
