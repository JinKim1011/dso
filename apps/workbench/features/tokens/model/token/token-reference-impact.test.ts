import { countTokenReferenceImpacts } from "@/features/tokens/model/token/token-reference-impact";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import { describe, expect, it } from "vitest";

function createGraph(): TokenGraphViewModel {
  return {
    schemaVersion: 1,
    root: { id: "root", label: "Design Tokens" },
    categories: [],
    tokenTypes: [
      {
        id: "primitive",
        parentTypeId: null,
        category: "color",
        type: "Primitive",
        kind: "primitive",
        values: [],
      },
      {
        id: "semantic",
        parentTypeId: "primitive",
        category: "color",
        type: "Surface",
        kind: "semantic",
        values: [
          {
            id: "surface",
            name: "surface",
            value: { kind: "modes" },
            references: { light: "primitive-100", dark: "primitive-900" },
          },
          {
            id: "border",
            name: "border",
            value: { kind: "single", value: "" },
            references: { value: "primitive-100" },
          },
        ],
      },
    ],
  };
}

describe("countTokenReferenceImpacts", () => {
  it("counts direct references from all token slots", () => {
    expect(
      countTokenReferenceImpacts(createGraph(), "primitive-100", "primitive"),
    ).toBe(2);
  });

  it("does not count primitive references on primitive tokens", () => {
    expect(
      countTokenReferenceImpacts(createGraph(), "primitive-900", "semantic"),
    ).toBe(0);
  });
});
