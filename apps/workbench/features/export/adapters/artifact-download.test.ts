import { describe, expect, it, vi } from "vitest";
import {
  buildExportFileNames,
  createTimestampSuffix,
  downloadArtifact,
  normalizeDocumentFileName,
} from "@/features/export/adapters/artifact-download";

describe("artifact download adapter", () => {
  it("normalizes document names for filenames", () => {
    expect(normalizeDocumentFileName("  Acme Design System  ")).toBe(
      "acme-design-system",
    );
    expect(normalizeDocumentFileName("")).toBe("design-system");
  });

  it("creates stable timestamp suffixes", () => {
    const date = new Date("2026-12-21T19:36:36.631Z");

    expect(createTimestampSuffix(date)).toBe("2026-12-21T19-36-36-631Z");
  });

  it("builds source, JSON, and CSS filenames", () => {
    expect(
      buildExportFileNames(
        "Acme Design System",
        new Date("2026-12-21T19:36:36.631Z"),
      ),
    ).toEqual({
      sourceJson: "acme-design-system-2026-12-21T19-36-36-631Z.source.json",
      tokensJson: "acme-design-system-2026-12-21T19-36-36-631Z.tokens.json",
      tokensCss: "acme-design-system-2026-12-21T19-36-36-631Z.tokens.css",
    });
  });

  it("creates, clicks, removes, and revokes a local artifact", () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn(() => "blob:test-artifact");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL,
      revokeObjectURL,
    });

    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const append = vi.spyOn(document.body, "append");

    downloadArtifact({
      content: '{"schemaVersion":2}',
      fileName: "acme.tokens.json",
      mimeType: "application/json;charset=utf-8",
    });

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalledOnce();
    expect(append).toHaveBeenCalledWith(expect.any(HTMLAnchorElement));
    expect(revokeObjectURL).not.toHaveBeenCalled();
    expect(document.querySelector('a[download="acme.tokens.json"]')).toBeNull();

    vi.runOnlyPendingTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:test-artifact");

    click.mockRestore();
    append.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
});
