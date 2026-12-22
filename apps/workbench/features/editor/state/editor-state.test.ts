import { createDocument } from "@/features/editor/model/document";
import {
  createEditorState,
  markEditorPersistenceError,
  markEditorPersistenceSaved,
  markEditorPersistenceSaving,
  markEditorHydrated,
  setEditorDocument,
} from "@/features/editor/state/editor-state";
import { setDocumentName } from "@/features/editor/model/document";
import { describe, expect, it } from "vitest";

describe("source document editor state", () => {
  it("tracks document and persistence transitions", () => {
    const initial = createEditorState(
      createDocument("Initial"),
    );
    const hydrated = markEditorHydrated(initial, initial.document);
    const named = setEditorDocument(hydrated, setDocumentName(hydrated.document, "Renamed"));
    const saving = markEditorPersistenceSaving(named);
    const saved = markEditorPersistenceSaved(saving);
    const errored = markEditorPersistenceError(saved, "IndexedDB unavailable");

    expect(named.document.name).toBe("Renamed");
    expect(saved.persistenceStatus).toBe("saved");
    expect(errored.persistenceStatus).toBe("error");
    expect(errored.persistenceError).toBe("IndexedDB unavailable");
  });
});
