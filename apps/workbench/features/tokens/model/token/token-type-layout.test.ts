import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { buildTokenTypeForest } from "@/features/tokens/model/token/token-type-hierarchy";
import { layoutTokenTypeForest } from "@/features/tokens/model/token/token-type-layout";
import { describe, expect, it } from "vitest";

function model(
  tokenTypes: Array<{
    id: string;
    parentTypeId: string | null;
    category: "color" | "spacing";
  }>,
): TokenGraphViewModel {
  return {
    schemaVersion: 1,
    root: { id: "root", label: "Design Tokens" },
    categories: [...new Set(tokenTypes.map((tokenType) => tokenType.category))].map(
      (category) => ({
        id: `category:${category}`,
        category,
        tokenTypeIds: tokenTypes
          .filter((tokenType) => tokenType.category === category)
          .map((tokenType) => tokenType.id),
      }),
    ),
    tokenTypes: tokenTypes.map((tokenType) => ({
      ...tokenType,
      type: tokenType.id,
      kind: "primitive",
      values: [],
    })),
  };
}

function layout(
  tokenTypes: Array<{
    id: string;
    parentTypeId: string | null;
    category: "color" | "spacing";
  }>,
) {
  const result = buildTokenTypeForest(model(tokenTypes));
  if (!result.ok) throw new Error(result.errors.map((error) => error.code).join(","));

  return layoutTokenTypeForest(result.forests, new Map(), {
    fallbackNodeWidth: 320,
    fallbackNodeHeight: 160,
    fallbackTokenHeight: 56,
    siblingGap: 24,
    depthGap: 120,
    categoryHeaderHeight: 40,
    categoryContentGap: 80,
    categoryGap: 80,
  });
}

describe("layoutTokenTypeForest", () => {
  it("centers a parent over sibling subtrees", () => {
    const result = layout([
      { id: "base", parentTypeId: null, category: "color" },
      { id: "a", parentTypeId: "base", category: "color" },
      { id: "b", parentTypeId: "base", category: "color" },
    ]);

    const base = result.nodes.find((node) => node.id === "base");
    const a = result.nodes.find((node) => node.id === "a");
    const b = result.nodes.find((node) => node.id === "b");

    expect(a?.subtreeWidth).toBe(320);
    expect(b?.subtreeWidth).toBe(320);
    expect(base?.subtreeWidth).toBe(664);
    expect(a?.x).toBe(-332);
    expect(b?.x).toBe(12);
    expect(base?.x).toBe(-160);
  });

  it("places multiple roots symmetrically", () => {
    const result = layout([
      { id: "base", parentTypeId: null, category: "color" },
      { id: "surface", parentTypeId: null, category: "color" },
    ]);

    const base = result.nodes.find((node) => node.id === "base");
    const surface = result.nodes.find((node) => node.id === "surface");

    expect(base?.x).toBe(-332);
    expect(surface?.x).toBe(12);
  });

  it("uses measured heights for depth positions", () => {
    const result = buildTokenTypeForest(
      model([
        { id: "base", parentTypeId: null, category: "color" },
        { id: "child", parentTypeId: "base", category: "color" },
      ]),
    );
    if (!result.ok) throw new Error("Expected a valid forest");

    const layoutResult = layoutTokenTypeForest(
      result.forests,
      new Map([
        ["base", { width: 320, height: 100 }],
        ["child", { width: 320, height: 250 }],
      ]),
    );

    expect(layoutResult.nodes.find((node) => node.id === "base")?.y).toBe(120);
    expect(layoutResult.nodes.find((node) => node.id === "child")?.y).toBe(400);
  });

  it("allows siblings under different parents to have different y positions", () => {
    const result = buildTokenTypeForest(
      model([
        { id: "tall", parentTypeId: null, category: "color" },
        { id: "short", parentTypeId: null, category: "color" },
        { id: "tall-child", parentTypeId: "tall", category: "color" },
        { id: "short-child", parentTypeId: "short", category: "color" },
      ]),
    );
    if (!result.ok) throw new Error("Expected a valid forest");

    const layoutResult = layoutTokenTypeForest(
      result.forests,
      new Map([
        ["tall", { width: 320, height: 400 }],
        ["short", { width: 320, height: 160 }],
        ["tall-child", { width: 320, height: 160 }],
        ["short-child", { width: 320, height: 160 }],
      ]),
    );

    const tallChild = layoutResult.nodes.find((node) => node.id === "tall-child");
    const shortChild = layoutResult.nodes.find((node) => node.id === "short-child");

    expect(tallChild?.y).toBe(700);
    expect(shortChild?.y).toBe(460);
  });

  it("recalculates sibling positions after a type is deleted", () => {
    const before = layout([
      { id: "base", parentTypeId: null, category: "color" },
      { id: "a", parentTypeId: "base", category: "color" },
      { id: "b", parentTypeId: "base", category: "color" },
    ]);

    const after = layout([
      { id: "base", parentTypeId: null, category: "color" },
      { id: "b", parentTypeId: "base", category: "color" },
    ]);

    expect(before.nodes.find((node) => node.id === "base")?.subtreeWidth).toBe(664);
    expect(after.nodes.find((node) => node.id === "base")?.subtreeWidth).toBe(320);
    expect(after.nodes.find((node) => node.id === "b")?.x).toBe(-160);
  });

  it("places categories at cumulative rendered heights", () => {
    const result = layout([
      { id: "color-base", parentTypeId: null, category: "color" },
      { id: "spacing-base", parentTypeId: null, category: "spacing" },
    ]);

    const color = result.categories.find((category) => category.category === "color");
    const spacing = result.categories.find((category) => category.category === "spacing");

    expect(color?.y).toBe(0);
    expect(spacing?.y).toBeGreaterThan(color?.y ?? 0);
  });
});
