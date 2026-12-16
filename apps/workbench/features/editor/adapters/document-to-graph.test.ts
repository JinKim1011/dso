import { documentToGraph } from "@/features/editor/adapters/document-to-graph";
import { createDocument, setToken, setTokenReference, setTokenType } from "@/features/editor/model/document";
import type { Document } from "@repo/contracts/source-document";
import { describe, expect, it } from "vitest";

describe("documentToGraph", () => {
  it("maps token types and primitive tokens into the graph view model", () => {
    let document = createDocument("Acme");
    document = setTokenType(document, {
      id: "primitive-color",
      parentTypeId: null,
      category: "color",
      name: "Primitive",
      kind: "primitive",
    });
    document = setToken(document, {
      id: "neutral",
      tokenTypeId: "primitive-color",
      name: "neutral-100",
      cssVar: "--base-neutral-100",
      order: 0,
      value: { kind: "single", value: "#fff" },
    });

    const graph = documentToGraph(document);

    expect(graph.tokenTypes).toHaveLength(1);
    expect(graph.tokenTypes[0]).toMatchObject({
      id: "primitive-color",
      category: "color",
      type: "Primitive",
      kind: "primitive",
    });
    expect(graph.tokenTypes[0]?.values[0]).toMatchObject({
      id: "neutral",
      name: "neutral-100",
      cssVar: "--base-neutral-100",
      meta: "#fff",
      preview: { kind: "single", value: "#fff" },
    });
  });

  it("maps direct mode references into graph references and previews", () => {
    let document = createDocument("Acme");
    document = setTokenType(document, {
      id: "primitive-color",
      parentTypeId: null,
      category: "color",
      name: "Primitive",
      kind: "primitive",
    });
    document = setTokenType(document, {
      id: "semantic-color",
      parentTypeId: "primitive-color",
      category: "color",
      name: "Surface",
      kind: "semantic",
    });
    document = setToken(document, {
      id: "light",
      tokenTypeId: "primitive-color",
      name: "light",
      cssVar: "--base-light",
      order: 0,
      value: { kind: "single", value: "#fff" },
    });
    document = setToken(document, {
      id: "dark",
      tokenTypeId: "primitive-color",
      name: "dark",
      cssVar: "--base-dark",
      order: 1,
      value: { kind: "single", value: "#000" },
    });
    document = setToken(document, {
      id: "surface",
      tokenTypeId: "semantic-color",
      name: "surface",
      cssVar: "--color-surface",
      order: 0,
      value: { kind: "modes" },
    });
    document = setTokenReference(document, {
      referencingTokenId: "surface",
      referencedTokenId: "light",
      slot: "light",
    });
    document = setTokenReference(document, {
      referencingTokenId: "surface",
      referencedTokenId: "dark",
      slot: "dark",
    });

    const graph = documentToGraph(document);
    const surface = graph.tokenTypes
      .find((tokenType) => tokenType.id === "semantic-color")
      ?.values.find((token) => token.id === "surface");

    expect(surface).toMatchObject({
      references: { light: "light", dark: "dark" },
      preview: { kind: "modes", light: "#fff", dark: "#000" },
      meta: "light / dark",
    });
  });

  it("throws for duplicate references", () => {
    let document: Document = createDocument("Acme");
    document.references = [
      { referencingTokenId: "token", referencedTokenId: "target", slot: "value" },
      { referencingTokenId: "token", referencedTokenId: "target", slot: "value" },
    ];

    expect(() => documentToGraph(document)).toThrow(
      'Duplicate reference for token "token" and slot "value".',
    );
  });
});
