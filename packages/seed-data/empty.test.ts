import { describe, expect, it } from "vitest";
import {
  cloneEmptyProjectTokenTypes,
  EMPTY_PROJECT_TOKEN_TYPES,
} from "@repo/seed-data/empty";

describe("empty project token types", () => {
  it("clones the canonical hierarchy for a project", () => {
    const projectId = "00000000-0000-4000-8000-000000000900";
    const types = cloneEmptyProjectTokenTypes(projectId);

    expect(types).toHaveLength(EMPTY_PROJECT_TOKEN_TYPES.length);
    expect(types.every((type) => type.projectId === projectId)).toBe(true);
    expect(types.every((type) => type.id !== "")).toBe(true);

    const ids = new Set(types.map((type) => type.id));
    expect(ids.size).toBe(types.length);
  });

  it("uses an id map for deterministic seed cloning", () => {
    const projectId = "00000000-0000-4000-8000-000000000901";
    const idMap = Object.fromEntries(
      EMPTY_PROJECT_TOKEN_TYPES.map((template, index) => [
        template.key,
        `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      ]),
    );
    const types = cloneEmptyProjectTokenTypes(projectId, idMap);

    expect(types[0]).toMatchObject({
      id: idMap.primitiveColor,
      projectId,
      name: "Base",
      category: "color",
      kind: "primitive",
      parentTypeId: null,
    });
  });
});
