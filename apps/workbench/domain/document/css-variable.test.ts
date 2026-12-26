import { describe, expect, it } from "vitest";
import { indexDocument } from "@/domain/document/index";
import {
  deriveDocumentCssVariables,
  deriveTokenCssVariable,
} from "@/domain/document/css-variable";
import { validateDerivedCssVariables } from "@/domain/document/validation/css-variable";
import type { Document } from "@/domain/document/types";

function fixture(): Document {
  return {
    schemaVersion: 1,
    name: "Test",
    agentContext: {
      purpose: "Purpose",
      usage: "Usage",
      constraints: "Constraints",
    },
    tokenTypes: [
      {
        id: "base",
        parentTypeId: null,
        category: "color",
        name: "Base",
        kind: "primitive",
      },
      {
        id: "surface",
        parentTypeId: null,
        category: "color",
        name: "Surface",
        kind: "semantic",
      },
    ],
    tokens: [
      {
        id: "neutral",
        tokenTypeId: "base",
        name: "neutral-900",
        order: 0,
        value: { kind: "single", value: "#111" },
      },
      {
        id: "background",
        tokenTypeId: "surface",
        name: "background",
        order: 0,
        value: { kind: "modes" },
      },
    ],
    references: [],
  };
}

describe("document CSS variable derivation", () => {
  it("derives primitive and semantic names deterministically", () => {
    const document = fixture();
    const index = indexDocument(document);
    const cssVariables = deriveDocumentCssVariables(index);

    expect(cssVariables.get("neutral")).toBe("--base-neutral-900");
    expect(cssVariables.get("background")).toBe("--color-surface-background");
  });

  it("returns null for semantic typography tokens", () => {
    const document = fixture();
    document.tokenTypes[0] = {
      id: "heading",
      parentTypeId: null,
      category: "typography",
      name: "heading",
      kind: "semantic",
    };
    document.tokens[0] = {
      id: "heading-token",
      tokenTypeId: "heading",
      name: "heading",
      order: 0,
      value: { kind: "typography" },
    };

    const index = indexDocument(document);
    expect(
      deriveTokenCssVariable(
        document.tokens[0],
        document.tokenTypes[0],
        index.tokenTypeById,
      ),
    ).toBeNull();
  });

  it("rejects duplicate derived CSS variables", () => {
    const document = fixture();
    document.tokens[1] = {
      id: "background",
      tokenTypeId: "base",
      name: "neutral-900",
      order: 0,
      value: { kind: "single", value: "#222" },
    };

    const index = indexDocument(document);
    expect(() => validateDerivedCssVariables(index)).toThrow(
      expect.objectContaining({ code: "duplicate-css-var" }),
    );
  });
});
