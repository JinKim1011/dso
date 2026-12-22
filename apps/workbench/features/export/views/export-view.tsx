"use client";

import { useEditor } from "@/features/editor/context/editor-context";
import { setAgentContext, setDocumentName } from "@/features/editor/model/document";
import { AppShell } from "@/_shared/shell/app-shell";
import { Text, Toaster } from "@repo/ui";
import { useMemo } from "react";
import { ExportHeader } from "@/features/export/components/export-header";
import { createExportState } from "@/features/export/state/export-state";
import {
  buildExportFileNames,
  downloadArtifact,
} from "@/features/export/adapters/artifact-download";

export function ExportView() {
  const { state, updateDocument } = useEditor();
  const exportViewState = useMemo(
    () => createExportState(state.document),
    [state.document],
  );
  const fileNames = useMemo(
    () => buildExportFileNames(state.document.name),
    [state.document.name],
  );

  const handleDownload = () => {
    if (exportViewState.status !== "ready") return;

    downloadArtifact({
      content: exportViewState.artifacts.tokensJson,
      fileName: fileNames.tokensJson,
      mimeType: "application/json;charset=utf-8",
    });
    downloadArtifact({
      content: exportViewState.artifacts.tokensCss,
      fileName: fileNames.tokensCss,
      mimeType: "text/css;charset=utf-8",
    });
  };

  return (
    <AppShell
      header={
        <ExportHeader
          disabled={exportViewState.status !== "ready"}
          onDownload={handleDownload}
        />
      }
    >
      <Toaster />
      <div className="gap-mini p-mini flex h-full flex-col">
        <Text variant="label-sm" as="h1">
          Export
        </Text>
        <div className="border-stroke-secondary rounded-mini grid grid-cols-2 gap-mini border p-mini">
          <label className="gap-micro flex flex-col">
            <Text variant="label-xs">Document name</Text>
            <input
              value={state.document.name}
              onChange={(event) =>
                updateDocument((document) =>
                  setDocumentName(document, event.target.value),
                )
              }
              className="border-stroke-secondary rounded-micro border px-mini py-micro"
            />
          </label>
          {(["purpose", "usage", "constraints"] as const).map((field) => (
            <label key={field} className="gap-micro flex flex-col">
              <Text variant="label-xs">
                {field === "purpose"
                  ? "Purpose"
                  : field === "usage"
                    ? "Usage"
                    : "Constraints"}
              </Text>
              <textarea
                value={state.document.agentContext[field]}
                onChange={(event) =>
                  updateDocument((document) =>
                    setAgentContext(document, {
                      ...document.agentContext,
                      [field]: event.target.value,
                    }),
                  )
                }
                className="border-stroke-secondary rounded-micro min-h-20 resize-y border px-mini py-micro"
              />
            </label>
          ))}
        </div>
        <div className="gap-mini grid flex-1 grid-cols-2 overflow-hidden">
          <section className="border-stroke-secondary rounded-mini flex min-h-0 flex-col border">
            <Text
              variant="label-sm"
              as="h2"
              className="px-mini py-micro border-stroke-secondary border-b"
            >
              Generated JSON
            </Text>
            <pre className="text-content-primary flex-1 overflow-auto p-mini font-mono text-xs">
              {exportViewState.status === "ready"
                ? exportViewState.artifacts.tokensJson
                : exportViewState.error.message}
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
              {exportViewState.status === "ready"
                ? exportViewState.artifacts.tokensCss
                : exportViewState.error.message}
            </pre>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
