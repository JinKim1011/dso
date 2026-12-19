import { describe, expect, it } from "vitest";
import { DocumentValidationError } from "@/domain/document/validation/errors";
import { indexDocument } from "@/domain/document/index";
import { resolvePrimitiveValue } from "@/domain/document/reference-resolution";
import { validateDocument } from "@/domain/document/validation/document";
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
        name: "neutral",
        cssVar: "--base-neutral",
        order: 0,
        value: { kind: "single", value: "#fff" },
      },
      {
        id: "background",
        tokenTypeId: "surface",
        name: "background",
        cssVar: "--color-background",
        order: 0,
        value: { kind: "modes" },
      },
    ],
    references: [
      {
        referencingTokenId: "background",
        referencedTokenId: "neutral",
        slot: "light",
      },
    ],
  };
}

describe("document domain", () => {
  it("validates and resolves a valid document", () => {
    const document = fixture();

    expect(() => validateDocument(document)).not.toThrow();

    const index = indexDocument(document);
    expect(resolvePrimitiveValue(index, "background", "light")).toBe("#fff");
  });

  it("rejects a missing token type", () => {
    const document = fixture();
    document.tokens[0]!.tokenTypeId = "missing";

    expect(() => validateDocument(document)).toThrow(DocumentValidationError);
  });

  it("rejects a hierarchy cycle", () => {
    const document = fixture();
    document.tokenTypes[0]!.parentTypeId = "surface";
    document.tokenTypes[1]!.parentTypeId = "base";

    expect(() => validateDocument(document)).toThrow(
      expect.objectContaining({ code: "token-type-cycle" }),
    );
  });

  it("rejects primitive var() values", () => {
    const document = fixture();
    document.tokens[0]!.value = {
      kind: "single",
      value: "var(--other)",
    };

    expect(() => validateDocument(document)).toThrow(
      expect.objectContaining({ code: "invalid-primitive-value" }),
    );
  });

  it("rejects incompatible reference targets", () => {
    const document = fixture();
    document.references[0]!.slot = "fontSize";

    expect(() => validateDocument(document)).toThrow(
      expect.objectContaining({ code: "unsupported-reference-slot" }),
    );
  });

  it("does not mutate the document while indexing", () => {
    const document = fixture();
    const snapshot = structuredClone(document);

    indexDocument(document);

    expect(document).toEqual(snapshot);
  });
});
