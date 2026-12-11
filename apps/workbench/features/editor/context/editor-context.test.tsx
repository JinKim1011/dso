import "fake-indexeddb/auto";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { DocumentStorage } from "@/features/editor/adapters/document-storage";
import { createDocument, setDocumentName } from "@/features/editor/model/document";
import { EditorProvider, useEditor } from "@/features/editor/context/editor-context";

describe("EditorProvider persistence", () => {
  it("loads the active document and saves edits after hydration", async () => {
    const storedDocument = setDocumentName(
      createDocument("Initial"),
      "Stored",
    );
    const storage: DocumentStorage = {
      load: vi.fn().mockResolvedValue(storedDocument),
      save: vi.fn().mockResolvedValue(undefined),
      clear: vi.fn().mockResolvedValue(undefined),
    };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <EditorProvider
        initialDocument={createDocument("Fallback")}
        storage={storage}
      >
        {children}
      </EditorProvider>
    );

    const current = renderHook(() => useEditor(), { wrapper });

    await waitFor(() => expect(current.result.current.state.isHydrated).toBe(true));
    expect(current.result.current.state.document.name).toBe("Stored");

    act(() => {
      current.result.current.updateDocument((document) =>
        setDocumentName(document, "Edited"),
      );
    });

    await waitFor(
      () => expect(storage.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Edited" }),
      ),
      { timeout: 1000 },
    );
    await waitFor(() =>
      expect(current.result.current.state.persistenceStatus).toBe("saved"),
    );
  });

  it("reports persistence failures visibly", async () => {
    const storage: DocumentStorage = {
      load: vi.fn().mockResolvedValue(null),
      save: vi.fn().mockRejectedValue(new Error("IndexedDB write failed")),
      clear: vi.fn().mockResolvedValue(undefined),
    };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <EditorProvider
        initialDocument={createDocument("Fallback")}
        storage={storage}
      >
        {children}
      </EditorProvider>
    );

    const current = renderHook(() => useEditor(), { wrapper });

    await waitFor(() =>
      expect(current.result.current.state.persistenceStatus).toBe("error"),
    );
    expect(current.result.current.state.persistenceError).toBe(
      "IndexedDB write failed",
    );
  });
});
