import { documentToGraph } from "@/features/editor/adapters/document-to-graph";
import {
  createDocument,
  setToken,
  setTokenType,
} from "@/features/editor/model/document";
import { validateTokenNameChange } from "@/features/tokens/model/token/token-name-validation";
import { describe, expect, it } from "vitest";

const document = setToken(
  setToken(
    setTokenType(createDocument("Radius"), {
      id: "radius-modal",
      parentTypeId: null,
      category: "radius",
      name: "modal",
      kind: "semantic",
    }),
    {
      id: "radius-modal-small",
      tokenTypeId: "radius-modal",
      name: "small",
      order: 0,
      value: { kind: "unresolved" },
    },
  ),
  {
    id: "radius-modal-large",
    tokenTypeId: "radius-modal",
    name: "large",
    order: 1,
    value: { kind: "unresolved" },
  },
);

const model = documentToGraph(document);

function rowByName(typeName: string, name: string) {
  const type = model.tokenTypes.find(
    (item) => item.category === "radius" && item.type === typeName,
  );
  const row = type?.values.find((item) => item.name === name);
  if (!type || !row) throw new Error(`Missing token ${typeName}/${name}`);
  return { type, row };
}

describe("validateTokenNameChange", () => {
  it("allows an unchanged name", () => {
    const { type, row } = rowByName("modal", "small");

    expect(
      validateTokenNameChange({
        draftModel: model,
        row,
        tokenTypeId: type.id,
        originalName: row.name,
        nextName: row.name,
      }),
    ).toBeNull();
  });

  it("rejects a name that is not a canonical final segment", () => {
    const { type, row } = rowByName("modal", "small");

    expect(
      validateTokenNameChange({
        draftModel: model,
        row,
        tokenTypeId: type.id,
        originalName: row.name,
        nextName: "very Small",
      }),
    ).toBe("Use lowercase letters, numbers, and single hyphens.");
  });

  it("allows a unique final segment under the type path", () => {
    const { type, row } = rowByName("modal", "small");

    expect(
      validateTokenNameChange({
        draftModel: model,
        row,
        tokenTypeId: type.id,
        originalName: row.name,
        nextName: "compact",
      }),
    ).toBeNull();
  });

  it("rejects a generated CSS path used by another token in the same type", () => {
    const { type, row } = rowByName("modal", "small");

    expect(
      validateTokenNameChange({
        draftModel: model,
        row,
        tokenTypeId: type.id,
        originalName: row.name,
        nextName: "large",
      }),
    ).toBe("That name is already used. Try another name.");
  });
});
