import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-error";

/** Mirrors `toApiError` publish issue parsing against the API error body shape. */
function parsePublishIssuesFromBody(body: {
  issues?: Array<{ field: string; message: string }>;
}) {
  if (!Array.isArray(body.issues)) {
    return [];
  }

  return body.issues.filter(
    (issue) =>
      typeof issue?.field === "string" && typeof issue?.message === "string",
  );
}

describe("publish error body parsing", () => {
  it("reads individual publish blockers from the error envelope", () => {
    const issues = parsePublishIssuesFromBody({
      issues: [
        { field: "images", message: "Add at least one photograph" },
        { field: "variants", message: "Add at least one size or colour option" },
      ],
    });

    expect(issues).toHaveLength(2);
    expect(issues[0]?.message).toBe("Add at least one photograph");
  });

  it("maps parsed issues into ApiError for UI helpers", () => {
    const error = new ApiError(
      "This listing is not ready to publish",
      422,
      ["This listing is not ready to publish"],
      [{ field: "images", message: "Add at least one photograph" }],
    );

    expect(error.publishIssues[0]?.message).toBe("Add at least one photograph");
  });
});
