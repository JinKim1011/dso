"use client";

import {
  createEditorState,
  markEditorPersistenceError,
  markEditorPersistenceSaved,
  markEditorPersistenceSaving,
  setEditorDocument,
  type EditorState,
} from "@/features/editor/state/editor-state";
import type { Document } from "@repo/contracts/source-document";
import type { ReactNode } from "react";
import { createContext, useContext, useMemo, useState } from "react";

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
