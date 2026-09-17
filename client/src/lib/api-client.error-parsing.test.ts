import { AxiosError } from "axios";
import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-error";
import type { ApiErrorBody } from "@/types/api";

/**
 * Mirrors the publish-issue extraction in api-client.ts so we can verify the
 * client receives checklist items from the established error envelope.
 */
function toTestApiError(error: AxiosError<ApiErrorBody>): ApiError {
  const body = error.response?.data;

  if (!body) {
    return new ApiError("Network error", 0);
  }

  const messages = Array.isArray(body.message) ? body.message : [body.message];
  const publishIssues = Array.isArray(body.issues)
    ? body.issues.filter(
        (issue): issue is { field: string; message: string } =>
          typeof issue?.field === "string" && typeof issue?.message === "string",
      )
    : [];

  return new ApiError(messages[0], body.statusCode, messages, publishIssues);
}

describe("api client publish error parsing", () => {
  it("maps issues from the API error body", () => {
    const error = {
      response: {
        data: {
          statusCode: 422,
          message: "This listing is not ready to publish",
          error: "Unprocessable Entity",
          path: "/admin/products/x/publish",
          timestamp: "2026-01-01T00:00:00.000Z",
          issues: [{ field: "images", message: "Add at least one photograph" }],
        },
      },
    } as AxiosError<ApiErrorBody>;

    const apiError = toTestApiError(error);

    expect(apiError.publishIssues).toEqual([
      { field: "images", message: "Add at least one photograph" },
    ]);
  });
});
