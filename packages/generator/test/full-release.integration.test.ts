import type { PublishedReleaseResponse } from "@repo/contracts/operation";
import { generateTokenArtifacts } from "@repo/generator/generator";
import { describe, expect, it } from "vitest";
import { generatorReleaseFixture } from "../test/fixtures/release";

describe("full release token generation", () => {
  it("generates stable JSON and CSS from a realistic normalized release", () => {
    const result = generateTokenArtifacts(generatorReleaseFixture);
    const document = JSON.parse(result.tokensJson);

    expect(document).toMatchObject({
      schemaVersion: 2,
      release: {
        id: generatorReleaseFixture.release.id,
        version: generatorReleaseFixture.release.version,
        publishedAt: generatorReleaseFixture.release.publishedAt,
      },
    });
    expect(document.categories.map(
      (category: { category: string }) => category.category,
    )).toEqual(["color", "typography"]);
    expect(document).not.toHaveProperty("tokens");
    expect(result.tokensJson).toContain('"light": "var(--base-neutral-0)"');
    expect(result.tokensJson).toContain('"fontWeight": "var(--font-bold)"');
    expect(result.tokensCss).toMatchInlineSnapshot(`
      ":root {
        --base-neutral-0: oklch(98.5% 0 0);
        --base-neutral-900: oklch(14.5% 0 0);
        --text-title: 1.125rem;
        --font-bold: 700;
        --leading-tight: 1.3;
        --color-surface: var(--base-neutral-0);
        --color-surface-light-only: var(--base-neutral-0);
      }

      [data-theme="dark"] {
        --color-surface: var(--base-neutral-900);
      }

      @layer components {
        .text-heading-strong {
          font-size: var(--text-title);
          font-weight: var(--font-bold);
          line-height: var(--leading-tight);
        }
      }
      "
    `);
    expect(result.tokensJson.endsWith("\n")).toBe(true);
    expect(result.tokensCss.endsWith("\n")).toBe(true);

    expect(generateTokenArtifacts(structuredClone(generatorReleaseFixture))).toEqual(
      result,
    );
  });

  it("ignores components, templates, and legacy release cssVar values", () => {
    const release: PublishedReleaseResponse = structuredClone(generatorReleaseFixture);
    release.components = [
      {
        id: "component-1",
        projectId: release.release.projectId,
        name: "Ignored",
        slug: "ignored",
        description: "not generated",
        documentPath: "../../../../README.md",
      },
    ];
    release.templates = [
      {
        id: "template-1",
        projectId: release.release.projectId,
        componentId: "component-1",
        name: "Ignored template",
        content: "{{secret}}",
      },
    ];
    for (const token of release.tokens) {
      token.cssVar = "--legacy-value;unsafe";
    }

    expect(generateTokenArtifacts(release)).toEqual(
      generateTokenArtifacts(generatorReleaseFixture),
    );
  });
});
