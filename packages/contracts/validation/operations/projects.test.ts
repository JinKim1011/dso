import { describe, expect, it } from "vitest";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import {
  generateProjectSlug,
  parseCreateProjectRequest,
} from "@repo/contracts/validation/operations/projects";

describe("project operations", () => {
  it("trims a project name and preserves it in the parsed request", () => {
    expect(parseCreateProjectRequest({ name: "  Design System  " })).toEqual({
      success: true,
      value: { name: "Design System" },
    });
  });

  it("generates a lowercase ASCII slug", () => {
    expect(generateProjectSlug("  Café & Design / System  ")).toBe("cafe-design-system");
  });

  it("rejects a name that cannot generate a slug", () => {
    expect(parseCreateProjectRequest({ name: "!!!" })).toMatchObject({
      success: false,
      issues: [
        expect.objectContaining({
          field: "name",
          code: "invalid-format",
        }),
      ],
    });
  });

  it("rejects unknown fields", () => {
    expect(
      parseCreateProjectRequest({ name: "Design System", slug: "manual" }),
    ).toMatchObject({
      success: false,
      issues: [
        expect.objectContaining({
          field: "slug",
          code: "unknown-field",
        }),
      ],
    });
  });

  it("rejects a generated slug that exceeds the project slug limit", () => {
    const name = "a".repeat(CONTRACT_LIMITS.projectSlug + 1);
    expect(parseCreateProjectRequest({ name })).toMatchObject({
      success: false,
      issues: [
        expect.objectContaining({
          field: "slug",
          code: "too-long",
        }),
      ],
    });
  });
});
