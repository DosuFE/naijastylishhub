import { ApiError } from "@/lib/api-client";

export function checkoutErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 400) {
      return error.message;
    }

    if (error.statusCode === 404) {
      return "We couldn't find that delivery address. Choose another address or add a new one.";
    }

    if (error.statusCode === 409) {
      return error.message;
    }

    if (error.statusCode === 401) {
      return "Please sign in to complete checkout.";
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't complete checkout. Please try again.";
  }

  return "We couldn't complete checkout. Please try again.";
}
