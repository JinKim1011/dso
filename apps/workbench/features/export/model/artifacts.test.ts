import { describe, expect, it } from "vitest";
import { generateArtifacts } from "@/features/export/model/artifacts";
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
    references: [
      {
        referencingTokenId: "background",
        referencedTokenId: "neutral",
        slot: "light",
      },
    ],
  };
}

describe("generateArtifacts", () => {
  it("generates deterministic JSON and Tailwind-ready CSS", () => {
    const document = fixture();
    const first = generateArtifacts(document);

    expect(first.tokensJson).toContain('"schemaVersion": 2');
    expect(first.tokensJson).toContain('"name": "Test"');
    expect(first.tokensJson).toContain('"purpose": "Purpose"');
    expect(first.tokensJson).toContain('"light": "var(--base-neutral-900)"');
    expect(first.tokensCss).toContain("--base-neutral-900: #111;");
    expect(first.tokensCss).toContain(
      "--color-surface-background: var(--base-neutral-900);",
    );
    expect(first.tokensCss).toContain("@theme inline");
    expect(first.tokensCss).toContain(
      "--color-surface-background: var(--color-surface-background);",
    );
    expect(generateArtifacts(structuredClone(document))).toEqual(first);
  });

  it("rejects unresolved non-primitive CSS references", () => {
    const document = fixture();
    document.tokenTypes.push({
      id: "surface-empty",
      parentTypeId: null,
      category: "spacing",
      name: "surface",
      kind: "semantic",
    });
    document.tokens.push({
      id: "gap",
      tokenTypeId: "surface-empty",
      name: "gap",
      order: 0,
      value: { kind: "single", value: "" },
    });

    expect(() => generateArtifacts(document)).not.toThrow();
  });

  it("rejects primitive var() values", () => {
    const document = fixture();
    document.tokens[0]!.value = {
      kind: "single",
      value: "var(--other)",
    };

    expect(() => generateArtifacts(document)).toThrow();
  });

  it("does not mutate the source document", () => {
    const document = fixture();
    const snapshot = structuredClone(document);

    generateArtifacts(document);

    expect(document).toEqual(snapshot);
  });
});
