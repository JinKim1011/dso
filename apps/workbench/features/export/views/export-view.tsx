"use client";

import { useEditor } from "@/features/editor/context/editor-context";
import { serializeDocument } from "@/features/editor/adapters/document-json";
import { AppShell } from "@/_shared/shell/app-shell";
import { Text, Toaster } from "@repo/ui";
import { useMemo } from "react";
import { ExportHeader } from "@/features/export/components/export-header";

export function ExportView() {
  const { state } = useEditor();
  const sourceJson = useMemo(
    () => serializeDocument(state.document),
    [state.document],
  );

  return (
    <AppShell
      header={<ExportHeader />}
    >
      <Toaster />
      <div className="gap-mini p-mini flex h-full flex-col">
        <Text variant="label-sm" as="h1">
          Export
        </Text>
        <div className="gap-mini grid flex-1 grid-cols-2 overflow-hidden">
          <section className="border-stroke-secondary rounded-mini flex min-h-0 flex-col border">
            <Text
              variant="label-sm"
              as="h2"
              className="px-mini py-micro border-stroke-secondary border-b"
            >
              Source JSON
            </Text>
            <pre className="text-content-primary flex-1 overflow-auto p-mini font-mono text-xs">
              {sourceJson}
            </pre>
          </section>
          <section className="border-stroke-secondary rounded-mini flex min-h-0 flex-col border">
            <Text
              variant="label-sm"
              as="h2"
              className="px-mini py-micro border-stroke-secondary border-b"
            >
              Generated CSS
            </Text>
            <pre className="text-content-tertiary flex-1 overflow-auto p-mini font-mono text-xs">
              CSS export is not implemented yet.
            </pre>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
