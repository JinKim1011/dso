import { indexDocument } from "@/domain/document/index";
import type { Document } from "@/domain/document/types";
import {
  validateTokenName,
  validateTokenNameChange,
} from "@/domain/document/validation/token-name";
import { describe, expect, it } from "vitest";

function fixture(): Document {
  return {
    schemaVersion: 1,
    name: "Test",
    agentContext: { purpose: "", usage: "", constraints: "" },
    tokenTypes: [
      {
        id: "primitive",
        parentTypeId: null,
        category: "color",
        name: "Base",
        kind: "primitive",
      },
    ],
    tokens: [
      {
        id: "small",
        tokenTypeId: "primitive",
        name: "small",
        order: 0,
        value: { kind: "single", value: "#fff" },
      },
      {
        id: "large",
        tokenTypeId: "primitive",
        name: "large",
        order: 1,
        value: { kind: "single", value: "#000" },
      },
    ],
    references: [],
  };
}

describe("token name validation", () => {
  it("validates canonical token names", () => {
    expect(validateTokenName("small")).toBeNull();
    expect(validateTokenName("Very Small")).toBe(
      "Use lowercase letters, numbers, and single hyphens.",
    );
  });

  it("allows an unchanged token name", () => {
    const index = indexDocument(fixture());
    expect(() => validateTokenNameChange(index, "small", "small")).not.toThrow();
  });

  it("rejects an invalid canonical token name", () => {
    const index = indexDocument(fixture());

    expect(() =>
      validateTokenNameChange(index, "small", "Very Small"),
    ).toThrow(
      expect.objectContaining({
        code: "invalid-token-name",
      }),
    );
  });

  it("rejects a name that produces a duplicate CSS variable", () => {
    const index = indexDocument(fixture());

    expect(() =>
      validateTokenNameChange(index, "small", "large"),
    ).toThrow(
      expect.objectContaining({
        code: "duplicate-css-var",
      }),
    );
  });
});
