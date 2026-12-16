"use client";

import type { DocumentStorage } from "@/features/editor/adapters/document-storage";
import { createDocumentStorage } from "@/features/editor/adapters/indexeddb-storage";
import {
  createEditorState,
  markEditorHydrated,
  markEditorPersistenceError,
  markEditorPersistenceSaved,
  markEditorPersistenceSaving,
  setEditorDocument,
  type EditorState,
} from "@/features/editor/state/editor-state";
import type { Document } from "@repo/contracts/source-document";
import { Toaster } from "@repo/ui";
import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

type EditorContextValue = {
  state: EditorState;
  setDocument: (document: Document) => void;
  updateDocument: (update: (document: Document) => Document) => void;
  markPersistenceSaving: () => void;
  markPersistenceSaved: () => void;
  markPersistenceError: (error: string) => void;
};

const EditorContext = createContext<EditorContextValue | undefined>(undefined);

export function EditorProvider({
  initialDocument,
  children,
  storage,
}: {
  initialDocument: Document;
  children: ReactNode;
  storage?: DocumentStorage;
}) {
  const [state, setState] = useState(() => createEditorState(initialDocument));

  const documentStorage = useMemo(() => storage ?? createDocumentStorage(), [storage]);

  useEffect(() => {
    if (state.persistenceStatus === "saving") {
      Toaster.toast.loading("Saving changes…", {
        id: "editor-persistence",
      });
    } else if (state.persistenceStatus === "saved") {
      Toaster.toast.success("Changes saved in this browser.", {
        id: "editor-persistence",
      });
    } else if (state.persistenceStatus === "error") {
      Toaster.toast.error(
        state.persistenceError ??
          "Couldn’t save changes in this browser. Please try again.",
        { id: "editor-persistence" },
      );
    }
  }, [state.persistenceError, state.persistenceStatus]);

  useEffect(() => {
    let cancelled = false;

    void documentStorage.load().then(
      (storedDocument) => {
        if (cancelled) return;

        setState((current) =>
          markEditorHydrated(current, storedDocument ?? current.document),
        );
      },
      (error) => {
        if (cancelled) return;

        setState((current) =>
          markEditorPersistenceError(
            markEditorHydrated(current, current.document),
            error instanceof Error
              ? error.message
              : "The active document could not be loaded.",
          ),
        );
      },
    );

    return () => {
      cancelled = true;
    };
  }, [documentStorage]);

  useEffect(() => {
    if (!state.isHydrated) return;

    const timeout = window.setTimeout(() => {
      setState(markEditorPersistenceSaving);

      void documentStorage.save(state.document).then(
        () => setState(markEditorPersistenceSaved),
        (error) => {
          setState((current) =>
            markEditorPersistenceError(
              current,
              error instanceof Error
                ? error.message
                : "The active document could not be saved.",
            ),
          );
        },
      );
    }, 150);

    return () => window.clearTimeout(timeout);
  }, [documentStorage, state.document, state.isHydrated]);

  const value = useMemo<EditorContextValue>(
    () => ({
      state,
      setDocument: (document) => {
        setState((current) => setEditorDocument(current, document));
      },
      updateDocument: (update) => {
        setState((current) => setEditorDocument(current, update(current.document)));
      },
      markPersistenceSaving: () => {
        setState(markEditorPersistenceSaving);
      },
      markPersistenceSaved: () => {
        setState(markEditorPersistenceSaved);
      },
      markPersistenceError: (error) => {
        setState((current) => markEditorPersistenceError(current, error));
      },
    }),
    [state],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorContextValue {
  const value = useContext(EditorContext);

  if (!value) {
    throw new Error("useEditor must be used inside EditorProvider");
  }

  return value;
}
