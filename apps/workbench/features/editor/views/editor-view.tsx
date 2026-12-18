"use client";

import { useEditor } from "@/features/editor/context/editor-context";
import {
  createToken,
  removeToken,
  updateToken,
} from "@/features/editor/model/document";
import { documentToGraph } from "@/features/editor/adapters/document-to-graph";
import type { TokenRowUpdate } from "@/features/tokens/model/token/token-row";
import { TokenGraphEditor } from "@/features/tokens/views/token-graph-editor";
import { AppShell } from "@/_shared/shell/app-shell";
import { EditorHeader } from "@/features/editor/components/editor-header";
import type { TokenCategory } from "@repo/contracts/validation/enum";
import { useMemo, useState } from "react";

function EditorWorkspace() {
  const { state, updateDocument } = useEditor();
  const [category, setCategory] = useState<TokenCategory | null>(null);
  const graph = useMemo(() => documentToGraph(state.document), [state.document]);

  const handleAddToken = (tokenTypeId: string): string => {
    const tokenId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${tokenTypeId}-${Date.now()}`;

    updateDocument((document) => createToken(document, tokenTypeId, tokenId));

    return tokenId;
  };

  const handleSaveToken = (rowId: string, update: TokenRowUpdate) => {
    updateDocument((document) => updateToken(document, rowId, update));
  };

  const handleDeleteToken = (rowId: string) => {
    updateDocument((document) => removeToken(document, rowId));
  };

  return (
    <AppShell
      header={
        <EditorHeader
          documentName={state.document.name}
          category={category}
          onCategoryChange={setCategory}
        />
      }
    >
      <TokenGraphEditor
        graph={graph}
        category={category}
        onAddToken={handleAddToken}
        onSaveToken={handleSaveToken}
        onDeleteToken={handleDeleteToken}
      />
    </AppShell>
  );
}

export function EditorView() {
  return <EditorWorkspace />;
}
