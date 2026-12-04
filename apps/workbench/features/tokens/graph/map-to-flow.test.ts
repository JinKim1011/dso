import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { buildTokenTypeForest } from "@/features/tokens/model/token/token-type-hierarchy";
import { layoutTokenTypeForest } from "@/features/tokens/model/token/token-type-layout";
import { mapTokenTypeLayoutToFlow } from "@/features/tokens/graph/map-to-flow";
import { describe, expect, it } from "vitest";

function model(): TokenGraphViewModel {
  return {
    schemaVersion: 1,
    root: { id: "root", label: "Design Tokens" },
    categories: [
      {
        id: "category:color",
        category: "color",
        tokenTypeIds: ["base", "neutral", "surface"],
      },
    ],
    tokenTypes: [
      {
        id: "base",
        parentTypeId: null,
        category: "color",
        type: "base",
        kind: "primitive",
        values: [],
      },
      {
        id: "neutral",
        parentTypeId: "base",
        category: "color",
        type: "neutral",
        kind: "semantic",
        values: [],
      },
      {
        id: "surface",
        parentTypeId: null,
        category: "color",
        type: "surface",
        kind: "semantic",
        values: [],
      },
    ],
  };
}

describe("mapTokenTypeLayoutToFlow", () => {
  it("creates category roots and parent-child edges", () => {
    const forestResult = buildTokenTypeForest(model());
    expect(forestResult.ok).toBe(true);
    if (!forestResult.ok) return;

    const layout = layoutTokenTypeForest(forestResult.forests, new Map());
    const flow = mapTokenTypeLayoutToFlow(layout);

    expect(flow.nodes.map((node) => node.id)).toEqual([
      "category:color",
      "base",
      "neutral",
      "surface",
    ]);
    expect(flow.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "edge:category:color->base",
          source: "category:color",
          target: "base",
          type: "smoothstep",
        }),
        expect.objectContaining({
          id: "edge:category:color->surface",
          source: "category:color",
          target: "surface",
          type: "smoothstep",
        }),
        expect.objectContaining({
          id: "edge:base->neutral",
          source: "base",
          target: "neutral",
          type: "smoothstep",
        }),
      ]),
    );
  });

  it("uses layout positions and node data", () => {
    const forestResult = buildTokenTypeForest(model());
    expect(forestResult.ok).toBe(true);
    if (!forestResult.ok) return;

    const layout = layoutTokenTypeForest(
      forestResult.forests,
      new Map([
        ["base", { width: 320, height: 240 }],
        ["neutral", { width: 320, height: 180 }],
        ["surface", { width: 320, height: 200 }],
      ]),
    );
    const flow = mapTokenTypeLayoutToFlow(layout);
    const base = flow.nodes.find((node) => node.id === "base");

    expect(base?.position).toEqual(
      expect.objectContaining({
        x: expect.any(Number),
        y: expect.any(Number),
      }),
    );
    expect(base?.data).toMatchObject({
      label: "base",
      kind: "primitive",
      values: [],
    });
  });
});
