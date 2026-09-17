import { ApiError } from "@/lib/api-client";

export function orderErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load your orders right now. Please try again.";
}
