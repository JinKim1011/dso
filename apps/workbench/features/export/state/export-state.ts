import type { Document } from "@/domain/document/types";
import { generateArtifacts } from "@/features/export/model/artifacts";
import type { ExportArtifacts } from "@/features/export/model/types";

export type ExportState =
  | {
      status: "ready";
      artifacts: ExportArtifacts;
    }
  | {
      status: "error";
      error: Error;
    };

export function createExportState(document: Document): ExportState {
  try {
    return {
      status: "ready",
      artifacts: generateArtifacts(document),
    };
  } catch (error) {
    return {
      status: "error",
      error: error instanceof Error ? error : new Error("Export could not be generated."),
    };
  }
}
