import { ApiError } from "@/lib/api-client";

export function adminProductErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.fieldErrors.length > 1) {
      return error.fieldErrors.join(" ");
    }

    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export function adminProductPublishIssues(error: unknown): string[] {
  if (error instanceof ApiError && error.publishIssues.length) {
    return error.publishIssues.map((issue) => issue.message);
  }

  if (error instanceof ApiError && error.statusCode === 422) {
    return [error.message];
  }

  return [];
}
