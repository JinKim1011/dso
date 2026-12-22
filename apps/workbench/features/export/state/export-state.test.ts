import { describe, expect, it } from "vitest";
import { createExportState } from "@/features/export/state/export-state";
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
    ],
    tokens: [
      {
        id: "neutral",
        tokenTypeId: "base",
        name: "neutral-900",
        order: 0,
        value: { kind: "single", value: "#111" },
      },
    ],
    references: [],
  };
}

describe("createExportState", () => {
  it("includes generated artifacts when export succeeds", () => {
    const state = createExportState(fixture());

    expect(state.status).toBe("ready");
    if (state.status === "ready") {
      expect(state.artifacts.tokensJson).toContain('"schemaVersion": 2');
      expect(state.artifacts.tokensJson).toContain('"name": "Test"');
      expect(state.artifacts.tokensJson).toContain('"purpose": "Purpose"');
      expect(state.artifacts.tokensCss).toContain("--base-neutral-900");
    }
  });

  it("reports export validation failures", () => {
    const document = fixture();
    document.tokens[0]!.value = {
      kind: "single",
      value: "var(--other)",
    };

    const state = createExportState(document);

    expect(state.status).toBe("error");
  });
});
