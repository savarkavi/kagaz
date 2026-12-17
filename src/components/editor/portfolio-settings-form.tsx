"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "convex/react";
import { Loader2, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { portfolioSettingsSchema } from "@/lib/form-validations";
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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";

interface PortfolioSettingsFormProps {
  portfolio: Doc<"portfolios">;
}

export default function PortfolioSettingsForm({
  portfolio,
}: PortfolioSettingsFormProps) {
  const router = useRouter();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const updateSettings = useMutation(api.portfolios.updatePortfolioSettings);
  const deletePortfolio = useMutation(api.portfolios.deletePortfolio);

  const form = useForm({
    defaultValues: {
      title: portfolio.title,
      slug: portfolio.slug,
    },
    validators: {
      onSubmit: portfolioSettingsSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const values = portfolioSettingsSchema.parse(value);

        await updateSettings({
          portfolioId: portfolio._id,
          title: values.title,
          slug: values.slug,
        });

        form.reset({
          title: values.title,
          slug: values.slug,
        });

        toast.add({
          type: "success",
          description: "Portfolio settings saved.",
        });
      } catch (error) {
        handleConvexError(error, "Unable to save portfolio settings.");
      }
    },
  });

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deletePortfolio({ portfolioId: portfolio._id });
      setDeleteDialogOpen(false);
      toast.add({
        type: "success",
        description: "Portfolio deleted.",
      });
      router.replace("/dashboard");
    } catch (error) {
      handleConvexError(error, "Unable to delete portfolio.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>General Settings</CardTitle>
          <CardDescription>
            Update your internal dashboard title and public portfolio URL slug.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void form.handleSubmit();
            }}
          >
            <FieldGroup className="gap-5">
              <form.Field name="title">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid} className="gap-1.5">
                      <FieldLabel htmlFor={field.name} className="text-xs">
                        Portfolio Title{" "}
                        <span className="text-muted-foreground">
                          (for your dashboard)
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
                        placeholder="e.g. Character Art 2026"
                        autoComplete="off"
                        className="h-10 rounded-lg bg-background px-3 text-sm"
                      />

                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

              <form.Field name="slug">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid} className="gap-1.5">
                      <FieldLabel htmlFor={field.name} className="text-xs">
                        URL Slug
                      </FieldLabel>
                      <div className="flex h-10 overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring/50">
                        <span className="flex shrink-0 items-center border-r bg-muted/40 px-3 font-mono text-xs text-muted-foreground">
                          kagaz.art/
                        </span>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                          placeholder="your-slug"
                          autoComplete="off"
                          className="h-full rounded-none border-0 bg-transparent px-3 font-mono text-sm shadow-none focus-visible:border-0 focus-visible:ring-0"
                        />
                      </div>
                      <FieldDescription className="text-xs">
                        Changing your slug will change your public portfolio URL
                        immediately.
                      </FieldDescription>
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

              <div className="rounded-lg border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
                Template:{" "}
                <span className="font-mono font-medium text-foreground">
                  {portfolio.templateId}
                </span>{" "}
                — templates are locked per portfolio. Create a new portfolio to
                try a different template.
              </div>
            </FieldGroup>

            <Separator className="my-6" />

            <form.Subscribe
              selector={(state) => [state.isDirty, state.isSubmitting]}
            >
              {([isDirty, isSubmitting]) => (
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!isDirty || isSubmitting}
                    onClick={() => form.reset()}
                    className="h-9 rounded-lg px-4"
                  >
                    Reset
                  </Button>
                  <Button
                    type="submit"
                    disabled={!isDirty || isSubmitting}
                    className="h-9 rounded-lg px-4 font-semibold"
                  >
                    {isSubmitting && (
                      <Loader2
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    )}
                    {isSubmitting ? "Saving…" : "Save Changes"}
                  </Button>
                </div>
              )}
            </form.Subscribe>
          </form>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader className="border-b border-destructive/20">
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Permanently delete this portfolio and all uploaded media (portrait,
            logo, and artworks). This cannot be undone.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-muted-foreground">
            Deleting{" "}
            <span className="font-medium text-foreground">
              {portfolio.title}
            </span>{" "}
            frees the slug{" "}
            <span className="font-mono text-foreground">/{portfolio.slug}</span>
            .
          </div>

          <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <DialogTrigger
              render={
                <Button
                  type="button"
                  variant="destructive"
                  className="h-9 shrink-0 rounded-lg px-4 font-semibold"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  Delete Portfolio
                </Button>
              }
            />

            <DialogContent className="gap-0 rounded-xl p-6 sm:max-w-md">
              <DialogHeader className="mb-4 border-b pb-4 pr-8">
                <DialogTitle className="text-base font-semibold">
                  Delete portfolio?
                </DialogTitle>
                <DialogDescription className="text-xs">
                  This will permanently delete{" "}
                  <span className="font-medium text-foreground">
                    {portfolio.title}
                  </span>{" "}
                  and remove all uploaded media associated with it.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="sm:flex-row">
                <DialogClose
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isDeleting}
                      className="h-9 rounded-lg px-4"
                    />
                  }
                >
                  Cancel
                </DialogClose>

                <Button
                  type="button"
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={handleDelete}
                  className="h-9 rounded-lg px-4 font-semibold"
                >
                  {isDeleting && (
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  )}
                  {isDeleting ? "Deleting…" : "Yes, delete portfolio"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}
