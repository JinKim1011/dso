import type { Document } from "@repo/contracts/source-document";

export type EditorPersistenceStatus = "idle" | "saving" | "saved" | "error";

export type EditorState = {
  document: Document;
  isHydrated: boolean;
  persistenceStatus: EditorPersistenceStatus;
  persistenceError: string | null;
};

export function createEditorState(document: Document): EditorState {
  return {
    document,
    isHydrated: false,
    persistenceStatus: "idle",
    persistenceError: null,
  };
}

export function setEditorDocument(state: EditorState, document: Document): EditorState {
  return {
    ...state,
    document,
  };
}

export function markEditorHydrated(
  state: EditorState,
  document: Document,
): EditorState {
  return {
    ...state,
    document,
    isHydrated: true,
  };
}

export function markEditorPersistenceSaving(state: EditorState): EditorState {
  return {
    ...state,
    persistenceStatus: "saving",
    persistenceError: null,
  };
}

export function markEditorPersistenceSaved(state: EditorState): EditorState {
  return {
    ...state,
    persistenceStatus: "saved",
    persistenceError: null,
  };
}

export function markEditorPersistenceError(
  state: EditorState,
  persistenceError: string,
): EditorState {
  return {
    ...state,
    persistenceStatus: "error",
    persistenceError,
  };
}
