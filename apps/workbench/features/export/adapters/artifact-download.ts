export type ExportMimeType =
  | "application/json;charset=utf-8"
  | "text/css;charset=utf-8";

export type DownloadArtifactInput = {
  content: string;
  fileName: string;
  mimeType: ExportMimeType;
};

export type ExportFileNames = {
  sourceJson: string;
  tokensJson: string;
  tokensCss: string;
};

export function normalizeDocumentFileName(documentName: string): string {
  const normalized = documentName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "");

  return normalized || "design-system";
}

export function createTimestampSuffix(date: Date): string {
  return date.toISOString().replace(/[:.]/gu, "-");
}

export function buildExportFileNames(
  documentName: string,
  date: Date = new Date(),
): ExportFileNames {
  const baseName = normalizeDocumentFileName(documentName);
  const timestamp = createTimestampSuffix(date);

  return {
    sourceJson: `${baseName}-${timestamp}.source.json`,
    tokensJson: `${baseName}-${timestamp}.tokens.json`,
    tokensCss: `${baseName}-${timestamp}.tokens.css`,
  };
}

export function downloadArtifact(input: DownloadArtifactInput): void {
  const blob = new Blob([input.content], { type: input.mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = objectUrl;
  anchor.download = input.fileName;
  anchor.style.display = "none";

  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 0);
}
