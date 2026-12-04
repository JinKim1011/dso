import type { PublishedReleaseResponse } from "@repo/contracts/operation";
import { TokenGraphValidationError, TokenResolutionError } from "@repo/generator/errors";
import { resolveTokenReferences } from "@repo/generator/reference-resolution";
import { describe, expect, it } from "vitest";
import {
  generatorReleaseFixture,
  unresolvedGeneratorReleaseFixture,
} from "../test/fixtures/release";

function copyRelease(): PublishedReleaseResponse {
  return structuredClone(generatorReleaseFixture);
}

function tokenByName(tokens: ReturnType<typeof resolveTokenReferences>, name: string) {
  return tokens.find((token) => token.name === name);
}

describe("resolveTokenReferences", () => {
  it("retains token type placement metadata for hierarchy generation", () => {
    const tokens = resolveTokenReferences(generatorReleaseFixture);

    expect(tokenByName(tokens, "surface")?.tokenTypeId).toBe(
      generatorReleaseFixture.tokenTypes.find(
        (tokenType) => tokenType.name === "surface",
      )?.id,
    );
  });

  it("resolves color modes independently to primitive CSS aliases", () => {
    const tokens = resolveTokenReferences(generatorReleaseFixture);

    expect(tokenByName(tokens, "neutral-0")?.value).toEqual({
      kind: "single",
      value: "oklch(98.5% 0 0)",
    });
    expect(tokenByName(tokens, "surface")?.value).toEqual({
      kind: "modes",
      light: "var(--base-neutral-0)",
      dark: "var(--base-neutral-900)",
    });
    expect(tokenByName(tokens, "surface-light-only")?.value).toEqual({
      kind: "modes",
      light: "var(--base-neutral-0)",
    });
  });

  it("resolves every typography slot to primitive CSS aliases", () => {
    const tokens = resolveTokenReferences(generatorReleaseFixture);

    expect(tokenByName(tokens, "heading-strong")?.value).toEqual({
      kind: "typography",
      fontSize: "var(--text-title)",
      fontWeight: "var(--font-bold)",
      lineHeight: "var(--leading-tight)",
    });
  });

  it("ignores legacy release cssVar values", () => {
    const release = copyRelease();
    for (const token of release.tokens) {
      token.cssVar = "--legacy-wrong-name; unsafe";
    }

    const tokens = resolveTokenReferences(release);

    expect(tokenByName(tokens, "neutral-0")?.cssVar).toBe("--base-neutral-0");
    expect(tokenByName(tokens, "surface")?.cssVar).toBe("--color-surface");
    expect(tokenByName(tokens, "heading-strong")?.cssVar).toBeNull();
    expect(tokenByName(tokens, "surface")?.value).toEqual({
      kind: "modes",
      light: "var(--base-neutral-0)",
      dark: "var(--base-neutral-900)",
    });
  });

  it("updates semantic aliases after a referenced primitive is renamed", () => {
    const release = copyRelease();
    const primitive = release.tokens.find((token) => token.name === "neutral-0")!;
    primitive.name = "neutral-50";

    const tokens = resolveTokenReferences(release);

    expect(tokenByName(tokens, "neutral-50")?.cssVar).toBe("--base-neutral-50");
    expect(tokenByName(tokens, "surface")?.value).toEqual({
      kind: "modes",
      light: "var(--base-neutral-50)",
      dark: "var(--base-neutral-900)",
    });
  });

  it("omits typography slots independently", () => {
    const release = copyRelease();
    const heading = release.tokens.find((token) => token.name === "heading-strong")!;
    release.references = release.references.filter(
      (reference) =>
        !(reference.referencingTokenId === heading.id && reference.slot === "fontWeight"),
    );

    const tokens = resolveTokenReferences(release);

    expect(tokenByName(tokens, "heading-strong")?.value).toEqual({
      kind: "typography",
      fontSize: "var(--text-title)",
      lineHeight: "var(--leading-tight)",
    });
  });

  it("does not fall back to stale semantic single literals", () => {
    const release = copyRelease();
    const primitiveType = {
      id: "00000000-0000-4000-8000-000000000310",
      projectId: release.release.projectId,
      parentTypeId: null,
      category: "spacing" as const,
      name: "Spacing",
      kind: "primitive" as const,
    };
    const semanticType = {
      id: "00000000-0000-4000-8000-000000000311",
      projectId: release.release.projectId,
      parentTypeId: primitiveType.id,
      category: "spacing" as const,
      name: "Spacing",
      kind: "semantic" as const,
    };
    const primitive = {
      id: "00000000-0000-4000-8000-000000000312",
      projectId: release.release.projectId,
      tokenTypeId: primitiveType.id,
      name: "spacing-2",
      cssVar: "--spacing-spacing-2",
      value: { kind: "single" as const, value: "2rem" },
    };
    const staleSemantic = {
      id: "00000000-0000-4000-8000-000000000313",
      projectId: release.release.projectId,
      tokenTypeId: semanticType.id,
      name: "small",
      cssVar: "--spacing-small",
      value: { kind: "single" as const, value: "1rem" },
    };
    const unresolvedSemantic = {
      ...staleSemantic,
      id: "00000000-0000-4000-8000-000000000314",
      name: "tiny",
      cssVar: "--spacing-tiny",
      value: { kind: "unresolved" as const },
    };

    release.tokenTypes.push(primitiveType, semanticType);
    release.tokens.push(primitive, staleSemantic, unresolvedSemantic);

    const result = resolveTokenReferences(release);

    expect(tokenByName(result, "small")?.value).toEqual({ kind: "unresolved" });
    expect(tokenByName(result, "tiny")?.value).toEqual({ kind: "unresolved" });
  });

  it("preserves safe stored literals for semantic single values", () => {
    const release = copyRelease();
    const semantic = {
      projectId: release.release.projectId,
      id: "00000000-0000-4000-8000-000000000301",
      tokenTypeId: release.tokenTypes.find(
        (tokenType) => tokenType.category === "color" && tokenType.kind === "semantic",
      )!.id,
      name: "literal-spacing",
      cssVar: "--color-literal-spacing",
      value: { kind: "single" as const, value: "1rem" },
    };

    release.tokens.push(semantic);
    const result = resolveTokenReferences(release);

    expect(result.find((token) => token.name === "literal-spacing")?.value).toEqual({
      kind: "single",
      value: "1rem",
    });
  });

  it("rejects stored var aliases without normalized single references", () => {
    const release = copyRelease();
    const source = {
      projectId: release.release.projectId,
      id: "00000000-0000-4000-8000-000000000302",
      tokenTypeId: release.tokenTypes.find(
        (tokenType) => tokenType.category === "color" && tokenType.kind === "semantic",
      )!.id,
      name: "stored-alias",
      cssVar: "--color-stored-alias",
      value: { kind: "single" as const, value: "var(--spacing-missing)" },
    };
    release.tokens.push(source);

    expect(() => resolveTokenReferences(release)).toThrowError(
      expect.objectContaining({
        code: "stored-css-alias",
        tokenId: source.id,
        slot: "value",
      }),
    );
  });

  it("resolves shadow modes with the same alias rules as color", () => {
    const release = copyRelease();
    for (const tokenType of release.tokenTypes) {
      if (tokenType.category === "color") tokenType.category = "shadow";
    }

    const tokens = resolveTokenReferences(release);

    expect(tokenByName(tokens, "surface")?.value).toEqual({
      kind: "modes",
      light: "var(--base-neutral-0)",
      dark: "var(--base-neutral-900)",
    });
  });

  it("fails all resolution when any token is unresolved", () => {
    expect(() => resolveTokenReferences(unresolvedGeneratorReleaseFixture)).toThrowError(
      expect.objectContaining({
        code: "unresolved-token",
        tokenId: "00000000-0000-4000-8000-000000000209",
      }),
    );
  });

  it("rejects references originating from primitive tokens", () => {
    const release = copyRelease();
    const source = release.tokens.find((token) => token.name === "neutral-0")!;
    const target = release.tokens.find((token) => token.name === "neutral-900")!;
    release.references.push({
      referencingTokenId: source.id,
      referencedTokenId: target.id,
      projectId: release.release.projectId,
      slot: "value",
    });

    expect(() => resolveTokenReferences(release)).toThrowError(
      expect.objectContaining({
        code: "primitive-reference-source",
        tokenId: source.id,
      }),
    );
  });

  it("safely rejects semantic-to-semantic cycles", () => {
    const release = copyRelease();
    const source = release.tokens.find((token) => token.name === "surface")!;
    const target = release.tokens.find((token) => token.name === "surface-light-only")!;
    const existing = release.references.find(
      (reference) =>
        reference.referencingTokenId === source.id && reference.slot === "light",
    )!;
    existing.referencedTokenId = target.id;
    release.references.push({
      referencingTokenId: target.id,
      referencedTokenId: source.id,
      projectId: release.release.projectId,
      slot: "dark",
    });

    expect(() => resolveTokenReferences(release)).toThrowError(
      expect.objectContaining({
        code: "incompatible-reference-target",
        tokenId: source.id,
        slot: "light",
      }),
    );
  });

  it("does not expose token values in resolution errors", () => {
    try {
      resolveTokenReferences(unresolvedGeneratorReleaseFixture);
      throw new Error("Expected token resolution to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(TokenResolutionError);
      expect(error).not.toBeInstanceOf(String);
      expect(String(error)).not.toContain("oklch");
    }
  });

  it("rejects duplicate derived CSS variable names", () => {
    const release = copyRelease();
    const neutral0 = release.tokens.find((token) => token.name === "neutral-0")!;
    const neutral900 = release.tokens.find((token) => token.name === "neutral-900")!;
    neutral900.name = "neutral 0";

    expect(() => resolveTokenReferences(release)).toThrowError(
      expect.objectContaining({
        code: "duplicate-css-var",
      }),
    );

    expect(neutral0.cssVar).toBe("--base-neutral-0");
    expect(neutral900.cssVar).toBe("--base-neutral-900");
  });

  it("rejects names that cannot produce a CSS variable", () => {
    const release = copyRelease();
    release.tokens[0]!.name = "///";

    expect(() => resolveTokenReferences(release)).toThrowError(
      expect.objectContaining({
        code: "invalid-css-var",
        tokenId: release.tokens[0]!.id,
      }),
    );
  });
});
