import { ApiError } from "@/lib/api-client";

export function addressErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 400) {
      return error.message;
    }

    if (error.statusCode === 401) {
      return "Please sign in to save a delivery address.";
    }

    if (error.statusCode === 409) {
      return error.message;
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't save your address. Please try again.";
  }

  return "We couldn't save your address. Please try again.";
}
