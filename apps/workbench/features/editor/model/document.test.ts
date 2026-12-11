import {
  clearTokenReference,
  createDocument,
  removeToken,
  removeTokenType,
  setAgentContext,
  setDocumentName,
  setToken,
  setTokenReference,
  setTokenType,
  setTokenValue,
} from "@/features/editor/model/document";
import type { Document, Token, TokenType } from "@repo/contracts/source-document";
import { describe, expect, it } from "vitest";

const primitiveType: TokenType = {
  id: "type-primitive",
  parentTypeId: null,
  category: "color",
  name: "Primitive",
  kind: "primitive",
};

const semanticType: TokenType = {
  id: "type-semantic",
  parentTypeId: "type-primitive",
  category: "color",
  name: "Surface",
  kind: "semantic",
};

const primitiveToken: Token = {
  id: "token-neutral",
  tokenTypeId: primitiveType.id,
  name: "neutral-100",
  cssVar: "--base-neutral-100",
  order: 0,
  value: { kind: "single", value: "oklch(92% 0 0)" },
};

const semanticToken: Token = {
  id: "token-surface",
  tokenTypeId: semanticType.id,
  name: "surface",
  cssVar: "--color-surface",
  order: 0,
  value: { kind: "single", value: "" },
};

function buildDocumentFixture(): Document {
  let document = createDocument("Acme Design System");
  document = setTokenType(document, primitiveType);
  document = setTokenType(document, semanticType);
  document = setToken(document, primitiveToken);
  document = setToken(document, semanticToken);
  return setTokenReference(document, {
    referencingTokenId: semanticToken.id,
    referencedTokenId: primitiveToken.id,
    slot: "value",
  });
}

describe("source document editor model", () => {
  it("creates independent default documents", () => {
    const first = createDocument("First");
    const second = createDocument("Second");

    first.agentContext.purpose = "Changed";

    expect(second.agentContext.purpose).not.toBe("Changed");
  });

  it("updates metadata without mutating the original", () => {
    const original = buildDocumentFixture();
    const named = setDocumentName(original, "Updated name");
    const contextualized = setAgentContext(named, {
      purpose: "Purpose",
      usage: "Usage",
      constraints: "Constraints",
    });

    expect(original.name).toBe("Acme Design System");
    expect(contextualized.name).toBe("Updated name");
  });

  it("updates values and removes dependent references", () => {
    const updated = setTokenValue(buildDocumentFixture(), semanticToken.id, {
      kind: "modes",
    });
    const removed = removeToken(updated, primitiveToken.id);

    expect(updated.tokens.find((token) => token.id === semanticToken.id)?.value).toEqual({
      kind: "modes",
    });
    expect(removed.references).toEqual([]);
  });

  it("replaces references on a slot and clears them", () => {
    const replaced = setTokenReference(buildDocumentFixture(), {
      referencingTokenId: semanticToken.id,
      referencedTokenId: primitiveToken.id,
      slot: "light",
    });
    const cleared = clearTokenReference(replaced, semanticToken.id, "light");

    expect(replaced.references).toContainEqual({
      referencingTokenId: semanticToken.id,
      referencedTokenId: primitiveToken.id,
      slot: "light",
    });
    expect(cleared.references).toContainEqual(expect.objectContaining({ slot: "value" }));
  });

  it("removes a token type subtree and related tokens", () => {
    const removed = removeTokenType(buildDocumentFixture(), primitiveType.id);

    expect(removed.tokenTypes).toEqual([]);
    expect(removed.tokens).toEqual([]);
    expect(removed.references).toEqual([]);
  });
});
