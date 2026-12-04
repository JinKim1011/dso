import type { PublishedReleaseResponse } from "@repo/contracts/operation";
import { TokensJsonRenderError } from "@repo/generator/errors";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import { resolveTokenReferences } from "@repo/generator/reference-resolution";
import {
  buildGeneratedTokenPayload,
  renderTokensJson,
} from "@repo/generator/tokens-json";
import { renderTokensCss } from "@repo/generator/tokens-css";
import { describe, expect, it } from "vitest";
import {
  generatorReleaseFixture,
  generatorTokenDocumentV2Fixture,
} from "../test/fixtures/release";

function reverseObjectProperties(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(reverseObjectProperties);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, entry]) => [key, reverseObjectProperties(entry)]),
  );
}

describe("renderTokensJson", () => {
  it("defines the schema 2 hierarchy contract fixture", () => {
    expect(`${JSON.stringify(generatorTokenDocumentV2Fixture, null, 2)}\n`)
      .toMatchInlineSnapshot(`
        "{
          "schemaVersion": 2,
          "release": {
            "id": "00000000-0000-4000-8000-000000000020",
            "version": "1",
            "publishedAt": "2026-11-20T10:05:00.000Z"
          },
          "categories": [
            {
              "category": "color",
              "tokenTypes": [
                {
                  "id": "00000000-0000-4000-8000-000000000101",
                  "parentTypeId": null,
                  "name": "Base",
                  "kind": "primitive",
                  "tokens": [
                    {
                      "id": "00000000-0000-4000-8000-000000000201",
                      "name": "neutral-0",
                      "cssVar": "--base-neutral-0",
                      "value": {
                        "kind": "single",
                        "value": "oklch(98.5% 0 0)"
                      }
                    },
                    {
                      "id": "00000000-0000-4000-8000-000000000202",
                      "name": "neutral-900",
                      "cssVar": "--base-neutral-900",
                      "value": {
                        "kind": "single",
                        "value": "oklch(14.5% 0 0)"
                      }
                    }
                  ],
                  "tokenTypes": [
                    {
                      "id": "00000000-0000-4000-8000-000000000102",
                      "parentTypeId": "00000000-0000-4000-8000-000000000101",
                      "name": "surface",
                      "kind": "semantic",
                      "tokens": [
                        {
                          "id": "00000000-0000-4000-8000-000000000206",
                          "name": "surface",
                          "cssVar": "--color-surface",
                          "value": {
                            "kind": "modes",
                            "light": "var(--base-neutral-0)",
                            "dark": "var(--base-neutral-900)"
                          }
                        },
                        {
                          "id": "00000000-0000-4000-8000-000000000207",
                          "name": "surface-light-only",
                          "cssVar": "--color-surface-light-only",
                          "value": {
                            "kind": "modes",
                            "light": "var(--base-neutral-0)"
                          }
                        }
                      ],
                      "tokenTypes": [
                        {
                          "id": "00000000-0000-4000-8000-000000000108",
                          "parentTypeId": "00000000-0000-4000-8000-000000000102",
                          "name": "interactive",
                          "kind": "semantic",
                          "tokens": [],
                          "tokenTypes": []
                        }
                      ]
                    }
                  ]
                },
                {
                  "id": "00000000-0000-4000-8000-000000000107",
                  "parentTypeId": null,
                  "name": "Empty",
                  "kind": "primitive",
                  "tokens": [],
                  "tokenTypes": []
                }
              ]
            },
            {
              "category": "typography",
              "tokenTypes": [
                {
                  "id": "00000000-0000-4000-8000-000000000103",
                  "parentTypeId": null,
                  "name": "font-size",
                  "kind": "primitive",
                  "tokens": [
                    {
                      "id": "00000000-0000-4000-8000-000000000203",
                      "name": "title",
                      "cssVar": "--text-title",
                      "value": {
                        "kind": "single",
                        "value": "1.125rem"
                      }
                    }
                  ],
                  "tokenTypes": []
                },
                {
                  "id": "00000000-0000-4000-8000-000000000104",
                  "parentTypeId": null,
                  "name": "font-weight",
                  "kind": "primitive",
                  "tokens": [
                    {
                      "id": "00000000-0000-4000-8000-000000000204",
                      "name": "bold",
                      "cssVar": "--font-bold",
                      "value": {
                        "kind": "single",
                        "value": "700"
                      }
                    }
                  ],
                  "tokenTypes": []
                },
                {
                  "id": "00000000-0000-4000-8000-000000000105",
                  "parentTypeId": null,
                  "name": "line-height",
                  "kind": "primitive",
                  "tokens": [
                    {
                      "id": "00000000-0000-4000-8000-000000000205",
                      "name": "tight",
                      "cssVar": "--leading-tight",
                      "value": {
                        "kind": "single",
                        "value": "1.3"
                      }
                    }
                  ],
                  "tokenTypes": []
                },
                {
                  "id": "00000000-0000-4000-8000-000000000106",
                  "parentTypeId": null,
                  "name": "typography",
                  "kind": "semantic",
                  "tokens": [
                    {
                      "id": "00000000-0000-4000-8000-000000000208",
                      "name": "heading-strong",
                      "cssVar": null,
                      "value": {
                        "kind": "typography",
                        "fontSize": "var(--text-title)",
                        "fontWeight": "var(--font-bold)",
                        "lineHeight": "var(--leading-tight)"
                      }
                    }
                  ],
                  "tokenTypes": []
                }
              ]
            }
          ]
        }
        "
      `);
  });

  it("builds the schema 2 hierarchy payload with stable empty and child nodes", () => {
    const payload = buildGeneratedTokenPayload(
      generatorReleaseFixture.tokenTypes,
      resolveTokenReferences(generatorReleaseFixture),
    );

    expect(payload).toEqual({
      schemaVersion: generatorTokenDocumentV2Fixture.schemaVersion,
      categories: generatorTokenDocumentV2Fixture.categories,
    });
  });

  it("builds preview payload without release metadata", () => {
    const payload = buildGeneratedTokenPayload(
      generatorReleaseFixture.tokenTypes,
      resolveTokenReferences(generatorReleaseFixture),
    );

    expect(payload).not.toHaveProperty("release");
    expect(payload).toEqual({
      schemaVersion: 2,
      categories: generatorTokenDocumentV2Fixture.categories,
    });
  });

  it("places every token type and token exactly once", () => {
    const payload = buildGeneratedTokenPayload(
      generatorReleaseFixture.tokenTypes,
      resolveTokenReferences(generatorReleaseFixture),
    );
    const tokenTypeIds: string[] = [];
    const tokenIds: string[] = [];

    function visitType(
      tokenType: (typeof payload.categories)[number]["tokenTypes"][number],
    ) {
      tokenTypeIds.push(tokenType.id);
      tokenIds.push(...tokenType.tokens.map((token) => token.id));
      tokenType.tokenTypes.forEach(visitType);
    }

    payload.categories.forEach((category) => category.tokenTypes.forEach(visitType));

    expect(tokenTypeIds.sort()).toEqual(
      generatorReleaseFixture.tokenTypes.map((tokenType) => tokenType.id).sort(),
    );
    expect(tokenIds.sort()).toEqual(
      generatorReleaseFixture.tokens.map((token) => token.id).sort(),
    );
  });

  it("is independent of token type and resolved token ordering", () => {
    const expected = buildGeneratedTokenPayload(
      generatorReleaseFixture.tokenTypes,
      resolveTokenReferences(generatorReleaseFixture),
    );
    const actual = buildGeneratedTokenPayload(
      [...generatorReleaseFixture.tokenTypes].reverse(),
      [...resolveTokenReferences(generatorReleaseFixture)].reverse(),
    );

    expect(JSON.stringify(actual)).toBe(JSON.stringify(expected));
  });

  it("builds and serializes a hierarchy at the maximum supported depth", () => {
    const release: PublishedReleaseResponse = structuredClone(generatorReleaseFixture);
    const template = release.tokenTypes[0]!;
    release.tokenTypes = Array.from(
      { length: CONTRACT_LIMITS.tokenTypeHierarchyDepth + 1 },
      (_, index) => ({
        ...template,
        id: `deep-type-${index}`,
        name: `deep-${index}`,
        parentTypeId: index === 0 ? null : `deep-type-${index - 1}`,
      }),
    );

    expect(() => renderTokensJson(release, [])).not.toThrow();
  });

  it("preserves same-named token types under different parents by ID", () => {
    const baseType = generatorReleaseFixture.tokenTypes.find(
      (tokenType) => tokenType.name === "Base",
    )!;
    const emptyType = generatorReleaseFixture.tokenTypes.find(
      (tokenType) => tokenType.name === "Empty",
    )!;
    const duplicateNameTypes = [
      {
        ...generatorReleaseFixture.tokenTypes[0]!,
        id: "same-name-child-a",
        parentTypeId: baseType.id,
        name: "duplicate",
        kind: "semantic" as const,
      },
      {
        ...generatorReleaseFixture.tokenTypes[0]!,
        id: "same-name-child-b",
        parentTypeId: emptyType.id,
        name: "duplicate",
        kind: "semantic" as const,
      },
    ];

    const payload = buildGeneratedTokenPayload(
      [...generatorReleaseFixture.tokenTypes, ...duplicateNameTypes],
      resolveTokenReferences(generatorReleaseFixture),
    );
    const colorRoots = payload.categories.find(
      (category) => category.category === "color",
    )!.tokenTypes;

    expect(
      colorRoots
        .flatMap((root) => root.tokenTypes)
        .filter((tokenType) => tokenType.name === "duplicate")
        .map((tokenType) => tokenType.id),
    ).toEqual(["same-name-child-a", "same-name-child-b"]);
  });

  it("rejects duplicate resolved tokens and token placement mismatches", () => {
    const tokens = resolveTokenReferences(generatorReleaseFixture);

    expect(() =>
      buildGeneratedTokenPayload(generatorReleaseFixture.tokenTypes, [
        ...tokens,
        tokens[0]!,
      ]),
    ).toThrowError(`Token "${tokens[0]!.id}" appears more than once.`);

    expect(() =>
      buildGeneratedTokenPayload(generatorReleaseFixture.tokenTypes, [
        { ...tokens[0]!, tokenTypeId: "missing-token-type" },
        ...tokens.slice(1),
      ]),
    ).toThrowError("references an unknown token type");
  });

  it("renders the contract fixture deterministically", () => {
    const output = renderTokensJson(
      generatorReleaseFixture,
      resolveTokenReferences(generatorReleaseFixture),
    );

    expect(output).toMatchInlineSnapshot(`
      "{
        "schemaVersion": 2,
        "release": {
          "id": "00000000-0000-4000-8000-000000000020",
          "version": "1",
          "publishedAt": "2026-11-20T10:05:00.000Z"
        },
        "categories": [
          {
            "category": "color",
            "tokenTypes": [
              {
                "id": "00000000-0000-4000-8000-000000000101",
                "parentTypeId": null,
                "name": "Base",
                "kind": "primitive",
                "tokens": [
                  {
                    "id": "00000000-0000-4000-8000-000000000201",
                    "name": "neutral-0",
                    "cssVar": "--base-neutral-0",
                    "value": {
                      "kind": "single",
                      "value": "oklch(98.5% 0 0)"
                    }
                  },
                  {
                    "id": "00000000-0000-4000-8000-000000000202",
                    "name": "neutral-900",
                    "cssVar": "--base-neutral-900",
                    "value": {
                      "kind": "single",
                      "value": "oklch(14.5% 0 0)"
                    }
                  }
                ],
                "tokenTypes": [
                  {
                    "id": "00000000-0000-4000-8000-000000000102",
                    "parentTypeId": "00000000-0000-4000-8000-000000000101",
                    "name": "surface",
                    "kind": "semantic",
                    "tokens": [
                      {
                        "id": "00000000-0000-4000-8000-000000000206",
                        "name": "surface",
                        "cssVar": "--color-surface",
                        "value": {
                          "kind": "modes",
                          "light": "var(--base-neutral-0)",
                          "dark": "var(--base-neutral-900)"
                        }
                      },
                      {
                        "id": "00000000-0000-4000-8000-000000000207",
                        "name": "surface-light-only",
                        "cssVar": "--color-surface-light-only",
                        "value": {
                          "kind": "modes",
                          "light": "var(--base-neutral-0)"
                        }
                      }
                    ],
                    "tokenTypes": [
                      {
                        "id": "00000000-0000-4000-8000-000000000108",
                        "parentTypeId": "00000000-0000-4000-8000-000000000102",
                        "name": "interactive",
                        "kind": "semantic",
                        "tokens": [],
                        "tokenTypes": []
                      }
                    ]
                  }
                ]
              },
              {
                "id": "00000000-0000-4000-8000-000000000107",
                "parentTypeId": null,
                "name": "Empty",
                "kind": "primitive",
                "tokens": [],
                "tokenTypes": []
              }
            ]
          },
          {
            "category": "typography",
            "tokenTypes": [
              {
                "id": "00000000-0000-4000-8000-000000000103",
                "parentTypeId": null,
                "name": "font-size",
                "kind": "primitive",
                "tokens": [
                  {
                    "id": "00000000-0000-4000-8000-000000000203",
                    "name": "title",
                    "cssVar": "--text-title",
                    "value": {
                      "kind": "single",
                      "value": "1.125rem"
                    }
                  }
                ],
                "tokenTypes": []
              },
              {
                "id": "00000000-0000-4000-8000-000000000104",
                "parentTypeId": null,
                "name": "font-weight",
                "kind": "primitive",
                "tokens": [
                  {
                    "id": "00000000-0000-4000-8000-000000000204",
                    "name": "bold",
                    "cssVar": "--font-bold",
                    "value": {
                      "kind": "single",
                      "value": "700"
                    }
                  }
                ],
                "tokenTypes": []
              },
              {
                "id": "00000000-0000-4000-8000-000000000105",
                "parentTypeId": null,
                "name": "line-height",
                "kind": "primitive",
                "tokens": [
                  {
                    "id": "00000000-0000-4000-8000-000000000205",
                    "name": "tight",
                    "cssVar": "--leading-tight",
                    "value": {
                      "kind": "single",
                      "value": "1.3"
                    }
                  }
                ],
                "tokenTypes": []
              },
              {
                "id": "00000000-0000-4000-8000-000000000106",
                "parentTypeId": null,
                "name": "typography",
                "kind": "semantic",
                "tokens": [
                  {
                    "id": "00000000-0000-4000-8000-000000000208",
                    "name": "heading-strong",
                    "cssVar": null,
                    "value": {
                      "kind": "typography",
                      "fontSize": "var(--text-title)",
                      "fontWeight": "var(--font-bold)",
                      "lineHeight": "var(--leading-tight)"
                    }
                  }
                ],
                "tokenTypes": []
              }
            ]
          }
        ]
      }
      "
    `);
  });

  it("is independent of release, object, and token array ordering", () => {
    const reorderedRelease = reverseObjectProperties(
      generatorReleaseFixture,
    ) as PublishedReleaseResponse;
    reorderedRelease.tokenTypes.reverse();
    reorderedRelease.tokens.reverse();
    reorderedRelease.references.reverse();

    const expected = renderTokensJson(
      generatorReleaseFixture,
      resolveTokenReferences(generatorReleaseFixture),
    );
    const actual = renderTokensJson(
      reorderedRelease,
      resolveTokenReferences(reorderedRelease),
    );

    expect(actual).toBe(expected);
  });

  it("rejects draft releases during published rendering", () => {
    const release: PublishedReleaseResponse = structuredClone(generatorReleaseFixture);
    release.release.status = "draft";

    expect(() => renderTokensJson(release, resolveTokenReferences(release))).toThrowError(
      "A published release must have published status.",
    );
  });

  it.each(["id", "version", "publishedAt"] as const)(
    "rejects missing published release %s",
    (field) => {
      const release = structuredClone(
        generatorReleaseFixture,
      ) as unknown as PublishedReleaseResponse & {
        release: Record<string, unknown>;
      };
      delete release.release[field];

      expect(() =>
        renderTokensJson(release, resolveTokenReferences(release)),
      ).toThrowError(TokensJsonRenderError);
    },
  );

  it("is independent of legacy cssVar fields in the release", () => {
    const release: PublishedReleaseResponse = structuredClone(generatorReleaseFixture);
    for (const token of release.tokens) {
      token.cssVar = "--release-value-must-be-ignored;unsafe";
    }

    const expected = renderTokensJson(
      generatorReleaseFixture,
      resolveTokenReferences(generatorReleaseFixture),
    );
    const actual = renderTokensJson(release, resolveTokenReferences(release));

    expect(actual).toBe(expected);
  });

  it("includes unresolved semantic single values without fallback literals", () => {
    const release: PublishedReleaseResponse = structuredClone(generatorReleaseFixture);
    const primitiveType = {
      id: "00000000-0000-4000-8000-000000000330",
      projectId: release.release.projectId,
      parentTypeId: null,
      category: "spacing" as const,
      name: "Spacing",
      kind: "primitive" as const,
    };
    const semanticType = {
      id: "00000000-0000-4000-8000-000000000331",
      projectId: release.release.projectId,
      parentTypeId: primitiveType.id,
      category: "spacing" as const,
      name: "Small",
      kind: "semantic" as const,
    };
    const semantic = {
      id: "00000000-0000-4000-8000-000000000332",
      projectId: release.release.projectId,
      tokenTypeId: semanticType.id,
      name: "small",
      cssVar: "--spacing-small",
      value: { kind: "single" as const, value: "1rem" },
    };

    release.tokenTypes.push(primitiveType, semanticType);
    release.tokens.push(semantic);

    const resolved = resolveTokenReferences(release);
    const output = JSON.parse(
      renderTokensJson(release, resolved),
    ) as { categories: Array<{ category: string; tokenTypes: unknown[] }> };
    const serialized = JSON.stringify(output);

    expect(serialized).not.toContain("1rem");
    expect(serialized).toContain('"kind":"unresolved"');

    const css = renderTokensCss(resolved);
    expect(css).not.toContain("--spacing-small:");
  });

  it("emits exactly one trailing newline", () => {
    const output = renderTokensJson(
      generatorReleaseFixture,
      resolveTokenReferences(generatorReleaseFixture),
    );

    expect(output.endsWith("\n")).toBe(true);
    expect(output.endsWith("\n\n")).toBe(false);
  });

  it("excludes non-token release data and machine-specific values", () => {
    const releaseWithExtras = {
      ...generatorReleaseFixture,
      signature: {
        algorithm: "Ed25519",
        keyId: "release-secret-key",
        value: "signing-secret",
      },
      apiKey: "dso_private_secret",
      trustPath: "/Users/private/.config/dso/trust.json",
      cachePath: "/Users/private/.cache/dso/release.json",
      outputPath: "/Users/private/project/tokens",
    };
    const resolved = resolveTokenReferences(releaseWithExtras);
    const output = renderTokensJson(releaseWithExtras, resolved);

    for (const forbidden of [
      "projectId",
      "components",
      "templates",
      "signature",
      "apiKey",
      "release-secret-key",
      "signing-secret",
      "trustPath",
      "cachePath",
      "outputPath",
      "/Users/private",
    ]) {
      expect(output).not.toContain(forbidden);
    }
  });
});
