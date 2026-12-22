import {
  parseDocument,
  serializeDocument,
} from "@/features/editor/adapters/document-json";
import { createDocument } from "@/features/editor/model/document";
import { describe, expect, it } from "vitest";

describe("source document JSON adapter", () => {
  it("serializes and parses a source document", () => {
    const document = createDocument("Acme Design System");

    expect(parseDocument(serializeDocument(document))).toEqual(document);
  });

  it("rejects invalid JSON", () => {
    expect(() => parseDocument("{")).toThrow(
      "Source document JSON is invalid.",
    );
  });

  it("rejects unsupported document structures", () => {
    expect(() => parseDocument(JSON.stringify({ schemaVersion: 2 }))).toThrow(
      "Source document has an unsupported structure.",
    );
  });
});
