import { ApiError } from "@/lib/api-client";

export function paymentErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "We couldn't find that payment. Return to checkout and try again.";
    }

    if (error.statusCode === 409) {
      return error.message;
    }

    if (error.statusCode === 400) {
      return error.message;
    }

    if (error.statusCode === 401) {
      return "Please sign in to continue your payment.";
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't process your payment right now. Please try again.";
  }

  return "We couldn't process your payment right now. Please try again.";
}
