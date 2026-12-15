import { toast } from "@/components/ui/toast";
import { ConvexError } from "convex/values";

export { cn } from "cn";

export const handleConvexError = (
  error: unknown,
  fallbackMessage = "Something went wrong. Please try again.",
) => {
  const errorMessage =
    error instanceof ConvexError
      ? (error.data as { message: string }).message
      : fallbackMessage;

  return toast.add({
    type: "error",
    description: errorMessage,
  });
};
