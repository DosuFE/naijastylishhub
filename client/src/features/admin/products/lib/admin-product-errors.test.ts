import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-error";
import {
  adminProductErrorMessage,
  adminProductPublishIssues,
} from "@/features/admin/products/lib/admin-product-errors";

describe("adminProductPublishIssues", () => {
  it("returns publish issue messages from ApiError", () => {
    const error = new ApiError("Not ready", 422, [], [
      { field: "images", message: "Add at least one photograph" },
    ]);

    expect(adminProductPublishIssues(error)).toEqual([
      "Add at least one photograph",
    ]);
  });

  it("falls back to the error message for 422", () => {
    const error = new ApiError("This listing is not ready to publish", 422);

    expect(adminProductPublishIssues(error)).toEqual([
      "This listing is not ready to publish",
    ]);
  });
});

describe("adminProductErrorMessage", () => {
  it("uses ApiError message", () => {
    expect(adminProductErrorMessage(new ApiError("Denied", 403))).toBe("Denied");
  });
});
