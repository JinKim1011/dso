import type {
  CategoryViewModel,
  TokenGraphViewModel,
  TokenTypeViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import { buildTokenTypeForest } from "@/features/tokens/model/token/token-type-hierarchy";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import { describe, expect, it } from "vitest";

function tokenType(
  id: string,
  parentTypeId: string | null = null,
  category: TokenTypeViewModel["category"] = "color",
  type = id,
): TokenTypeViewModel {
  return {
    id,
    parentTypeId,
    category,
    type,
    kind: "primitive",
    values: [] as TokenValueViewModel[],
  };
}

function model(
  tokenTypes: TokenTypeViewModel[],
  categories: CategoryViewModel[] = [
    {
      id: "category:color",
      category: "color",
      tokenTypeIds: tokenTypes.map((tokenType) => tokenType.id),
    },
  ],
): TokenGraphViewModel {
  return {
    schemaVersion: 1,
    root: {
      id: "root",
      label: "Design Tokens",
    },
    categories,
    tokenTypes,
  };
}

describe("buildTokenTypeForest", () => {
  it("builds roots and children with depths", () => {
    const result = buildTokenTypeForest(
      model([
        tokenType("base"),
        tokenType("neutral", "base"),
        tokenType("neutral-hover", "neutral"),
        tokenType("surface"),
      ]),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.forests).toHaveLength(1);
    expect(result.forests[0]?.category).toBe("color");
    expect(result.forests[0]?.roots.map((node) => node.id)).toEqual([
      "base",
      "surface",
    ]);
    expect(result.forests[0]?.roots[0]?.depth).toBe(0);
    expect(result.forests[0]?.roots[0]?.children[0]).toMatchObject({
      id: "neutral",
      depth: 1,
    });
    expect(result.forests[0]?.roots[0]?.children[0]?.children[0]).toMatchObject({
      id: "neutral-hover",
      depth: 2,
    });
  });

  it("sorts roots and siblings deterministically", () => {
    const result = buildTokenTypeForest(
      model([
        tokenType("z-root", null, "color", "z"),
        tokenType("b-root", null, "color", "b"),
        tokenType("z-child", "b-root", "color", "z"),
        tokenType("a-child", "b-root", "color", "a"),
      ]),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const root = result.forests[0]?.roots;
    expect(root?.map((node) => node.id)).toEqual(["b-root", "z-root"]);
    expect(root?.[0]?.children.map((node) => node.id)).toEqual([
      "a-child",
      "z-child",
    ]);
  });

  it("builds separate category forests", () => {
    const tokenTypes = [
      tokenType("color-base", null, "color"),
      tokenType("spacing-base", null, "spacing"),
    ];
    const result = buildTokenTypeForest(
      model(tokenTypes, [
        {
          id: "category:color",
          category: "color",
          tokenTypeIds: ["color-base"],
        },
        {
          id: "category:spacing",
          category: "spacing",
          tokenTypeIds: ["spacing-base"],
        },
      ]),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.forests.map((forest) => forest.category)).toEqual([
      "color",
      "spacing",
    ]);
  });

  it("rejects missing parents", () => {
    const result = buildTokenTypeForest(model([tokenType("surface", "missing")]));

    expect(result).toMatchObject({
      ok: false,
      errors: [
        {
          code: "missing-parent",
          tokenTypeId: "surface",
          parentTypeId: "missing",
        },
      ],
    });
  });

  it("rejects self parents", () => {
    const result = buildTokenTypeForest(model([tokenType("base", "base")]));

    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "self-parent", tokenTypeId: "base", parentTypeId: "base" }],
    });
  });

  it("rejects cross-category parents", () => {
    const result = buildTokenTypeForest(
      model([
        tokenType("typography-base", null, "typography"),
        tokenType("color-child", "typography-base", "color"),
      ]),
    );

    expect(result).toMatchObject({
      ok: false,
      errors: [
        {
          code: "cross-category-parent",
          tokenTypeId: "color-child",
          parentTypeId: "typography-base",
        },
      ],
    });
  });

  it("rejects cycles", () => {
    const result = buildTokenTypeForest(
      model([
        tokenType("a", "c"),
        tokenType("b", "a"),
        tokenType("c", "b"),
      ]),
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "cycle",
      }),
    );
  });

  it("rejects duplicate IDs", () => {
    const result = buildTokenTypeForest(
      model([tokenType("base"), tokenType("base")]),
    );

    expect(result).toMatchObject({
      ok: false,
      errors: [{ code: "duplicate-id", tokenTypeId: "base" }],
    });
  });

  it("rejects hierarchy depth beyond the contract limit", () => {
    const tokenTypes = Array.from(
      { length: CONTRACT_LIMITS.tokenTypeHierarchyDepth + 2 },
      (_, index) =>
        tokenType(`type-${index}`, index === 0 ? null : `type-${index - 1}`),
    );

    const result = buildTokenTypeForest(model(tokenTypes));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        code: "depth-limit",
        tokenTypeId: `type-${CONTRACT_LIMITS.tokenTypeHierarchyDepth + 1}`,
      }),
    );
  });
});
