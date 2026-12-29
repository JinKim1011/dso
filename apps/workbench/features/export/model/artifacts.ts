import type { Document } from "@/domain/document/types";
import { validateDocument } from "@/domain/document/validation/document";
import { resolveDocument } from "@/features/export/model/resolved-document";
import { renderArtifactsJson } from "@/features/export/model/artifacts-json";
import { renderArtifactsCss } from "@/features/export/model/artifacts-css";
import type { ExportArtifacts } from "@/features/export/model/types";

export function generateArtifacts(
  document: Document,
): ExportArtifacts {
  validateDocument(document);
  const resolved = resolveDocument(document);

  return {
    tokensJson: renderArtifactsJson(resolved),
    tokensCss: renderArtifactsCss(resolved),
  };
}
