import type { Token, TokenType } from "@repo/contracts/type";
import {
  deriveTokenCssVariable,
  findTokenCssVariableConflicts,
  findTypographyClassNameConflicts,
  validateTokenName,
} from "@repo/contracts/validation/token-naming";
import { describe, expect, it } from "vitest";

function token(id: string, tokenTypeId: string, name: string): Token {
  return {
    id,
    projectId: "project",
    tokenTypeId,
    name,
    cssVar: null,
    value: { kind: "single", value: "1rem" },
  };
}

describe("token naming", () => {
  const component: TokenType = {
    id: "component",
    projectId: "project",
    parentTypeId: null,
    category: "radius",
    name: "component",
    kind: "semantic",
  };
  const modal: TokenType = {
    id: "modal",
    projectId: "project",
    parentTypeId: component.id,
    category: "radius",
    name: "modal",
    kind: "semantic",
  };
  const card: TokenType = {
    id: "card",
    projectId: "project",
    parentTypeId: component.id,
    category: "radius",
    name: "card",
    kind: "semantic",
  };
  const typeIndex = new Map([
    [component.id, component],
    [modal.id, modal],
    [card.id, card],
  ]);

  it("uses the semantic hierarchy to distinguish same final segments", () => {
    expect(deriveTokenCssVariable(token("a", modal.id, "small"), modal, typeIndex)).toBe(
      "--radius-component-modal-small",
    );
    expect(deriveTokenCssVariable(token("b", card.id, "small"), card, typeIndex)).toBe(
      "--radius-component-card-small",
    );
  });

  it.each(["small", "hover-strong", "2xlarge"])(
    "accepts canonical final segment %s",
    (name) => {
      expect(validateTokenName(name)).toBeNull();
    },
  );

  it.each(["Small", "small inset", "-small", "small-", "small--large"])(
    "rejects non-canonical final segment %s",
    (name) => {
      expect(validateTokenName(name)).toBe(
        "Use lowercase letters, numbers, and single hyphens.",
      );
    },
  );

  it("reports conflicts after generated paths are normalized", () => {
    const tokens = [token("a", modal.id, "small"), token("b", modal.id, " small ")];

    expect(findTokenCssVariableConflicts(tokens, typeIndex)).toEqual(
      new Map([["--radius-component-modal-small", ["a", "b"]]]),
    );
  });

  it("reports duplicate assigned typography class names", () => {
    const typographyType: TokenType = {
      id: "typography",
      projectId: "project",
      parentTypeId: null,
      category: "typography",
      name: "typography",
      kind: "semantic",
    };
    const bodyA = {
      ...token("a", typographyType.id, "body"),
      value: { kind: "typography" } as const,
    };
    const bodyB = {
      ...token("b", typographyType.id, "body"),
      value: { kind: "typography" } as const,
    };

    expect(
      findTypographyClassNameConflicts(
        [bodyA, bodyB],
        new Map([[typographyType.id, typographyType]]),
        [
          {
            projectId: "project",
            referencingTokenId: "a",
            referencedTokenId: "font-size",
            slot: "fontSize",
          },
          {
            projectId: "project",
            referencingTokenId: "b",
            referencedTokenId: "font-size",
            slot: "fontSize",
          },
        ],
      ),
    ).toEqual(new Map([["text-body", ["a", "b"]]]));
  });

  it("ignores unassigned typography tokens", () => {
    const typographyType: TokenType = {
      id: "typography",
      projectId: "project",
      parentTypeId: null,
      category: "typography",
      name: "typography",
      kind: "semantic",
    };
    const bodyA = {
      ...token("a", typographyType.id, "body"),
      value: { kind: "typography" } as const,
    };
    const bodyB = {
      ...token("b", typographyType.id, "body"),
      value: { kind: "typography" } as const,
    };

    expect(
      findTypographyClassNameConflicts(
        [bodyA, bodyB],
        new Map([[typographyType.id, typographyType]]),
        [],
      ),
    ).toEqual(new Map());
  });
});
