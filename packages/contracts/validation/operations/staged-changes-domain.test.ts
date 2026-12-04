import {
  baseColorToken,
  modeToken,
  primitiveTokenType,
  semanticTokenType,
} from "@repo/contracts/fixtures/domain-contracts";
import { fixtureIds } from "@repo/contracts/fixtures/ids";
import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { Token, TokenReference, TokenType } from "@repo/contracts/type";
import { parseSaveStagedChangesRequest } from "@repo/contracts/validation/operations/staged-changes";
import { validateSaveStagedChanges } from "@repo/contracts/validation/operations/staged-changes-domain";
import { describe, expect, it } from "vitest";

const otherTarget: Token = {
  ...baseColorToken,
  id: "00000000-0000-4000-8000-00000000000c",
  name: "black",
  value: { kind: "single", value: "#000" },
};
const reference: TokenReference = {
  projectId: fixtureIds.project,
  referencingTokenId: modeToken.id,
  referencedTokenId: baseColorToken.id,
  slot: "light",
};
const tokens: Token[] = [modeToken, baseColorToken, otherTarget];
const tokenTypes: TokenType[] = [semanticTokenType, primitiveTokenType];
const emptyRequest: SaveStagedChangesRequest = {
  projectId: fixtureIds.project,
  changes: [],
};
const replaceRequest: SaveStagedChangesRequest = {
  projectId: fixtureIds.project,
  changes: [
    {
      operation: "update" as const,
      tokenId: modeToken.id,
      name: { before: "surface", after: "background" },
      references: [
        { slot: "light", beforeTokenId: baseColorToken.id, afterTokenId: otherTarget.id },
      ],
    },
  ],
};

function validate(
  request: SaveStagedChangesRequest,
  projectTokens = tokens,
  projectTypes = tokenTypes,
  projectReferences: TokenReference[] = [reference],
) {
  return validateSaveStagedChanges(
    request,
    projectTokens,
    projectTypes,
    projectReferences,
  );
}

describe("validateSaveStagedChanges", () => {
  it("allows semantic single reference assignment and clearing", () => {
    const spacingPrimitiveType: TokenType = {
      ...primitiveTokenType,
      id: "00000000-0000-4000-8000-000000000010",
      category: "spacing",
      name: "Spacing",
    };
    const spacingSemanticType: TokenType = {
      ...semanticTokenType,
      id: "00000000-0000-4000-8000-000000000011",
      category: "spacing",
      name: "Spacing",
    };
    const spacingPrimitive: Token = {
      ...baseColorToken,
      id: "00000000-0000-4000-8000-000000000012",
      tokenTypeId: spacingPrimitiveType.id,
      name: "spacing-2",
      value: { kind: "single", value: "2rem" },
    };
    const spacingSemantic: Token = {
      ...modeToken,
      id: "00000000-0000-4000-8000-000000000013",
      tokenTypeId: spacingSemanticType.id,
      name: "small",
      value: { kind: "single", value: "1rem" },
    };
    const reference: TokenReference = {
      projectId: fixtureIds.project,
      referencingTokenId: spacingSemantic.id,
      referencedTokenId: spacingPrimitive.id,
      slot: "value",
    };

    const assigned = validate(
      {
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "update",
            tokenId: spacingSemantic.id,
            value: {
              before: { kind: "single", value: "1rem" },
              after: { kind: "unresolved" },
            },
            references: [
              { slot: "value", beforeTokenId: null, afterTokenId: spacingPrimitive.id },
            ],
          },
        ],
      },
      [spacingSemantic, spacingPrimitive],
      [spacingPrimitiveType, spacingSemanticType],
      [],
    );
    expect(assigned.success).toBe(true);

    const cleared = validate(
      {
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "update",
            tokenId: spacingSemantic.id,
            value: {
              before: { kind: "single", value: "1rem" },
              after: { kind: "unresolved" },
            },
            references: [
              { slot: "value", beforeTokenId: spacingPrimitive.id, afterTokenId: null },
            ],
          },
        ],
      },
      [spacingSemantic, spacingPrimitive],
      [spacingPrimitiveType, spacingSemanticType],
      [reference],
    );
    expect(cleared.success).toBe(true);
  });

  it("rejects non-canonical names on the proposed state", () => {
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          name: { before: modeToken.name, after: "Invalid Name" },
          references: [],
        },
      ],
    };

    expect(validate(request)).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-name",
          tokenId: modeToken.id,
          field: "name",
        }),
      ]),
    });
  });

  it("rejects generated CSS path conflicts on the proposed state", () => {
    const conflicting = {
      ...modeToken,
      id: "00000000-0000-4000-8000-00000000000d",
      name: "surface-copy",
    };
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          name: { before: modeToken.name, after: conflicting.name },
          references: [],
        },
      ],
    };

    expect(
      validate(request, [...tokens, conflicting], tokenTypes, [
        reference,
        { ...reference, referencingTokenId: conflicting.id },
      ]),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "duplicate-css-variable",
          tokenId: modeToken.id,
          field: "name",
        }),
      ]),
    });
  });

  it.each(["var(--missing)", "calc(1px + VAR (--spacing))", "v\\61 r(--missing)"])(
    "rejects primitive CSS variables in the final batch: %s",
    (value) => {
      const request: SaveStagedChangesRequest = {
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "update" as const,
            tokenId: baseColorToken.id,
            value: { before: baseColorToken.value, after: { kind: "single", value } },
            references: [],
          },
        ],
      };
      expect(validate(request)).toMatchObject({
        success: false,
        issues: expect.arrayContaining([
          expect.objectContaining({ code: "invalid-value", tokenId: baseColorToken.id }),
          expect.objectContaining({
            code: "invalid-referenced-token-value",
            tokenId: modeToken.id,
          }),
        ]),
      });
      expect(validate(request, tokens, tokenTypes, [])).toMatchObject({
        success: false,
        issues: expect.arrayContaining([
          expect.objectContaining({ code: "invalid-value", tokenId: baseColorToken.id }),
        ]),
      });
    },
  );

  it("allows repairing a pre-existing primitive CSS variable", () => {
    const invalid: Token = {
      ...baseColorToken,
      value: { kind: "single", value: "var(--x)" },
    };
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: invalid.id,
          value: { before: invalid.value, after: baseColorToken.value },
          references: [],
        },
      ],
    };
    expect(validate(request, [modeToken, invalid, otherTarget]).success).toBe(true);
  });

  it("reports unrelated invalid references but permits a batch that repairs them", () => {
    const invalidReference: TokenReference = {
      ...reference,
      referencedTokenId: fixtureIds.release,
    };
    const untouched = validate(emptyRequest, tokens, tokenTypes, [invalidReference]);
    expect(untouched).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "missing-referenced-token",
          tokenId: modeToken.id,
          referencedTokenId: fixtureIds.release,
          field: "references.light",
        }),
      ]),
    });

    const repair: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          references: [
            {
              slot: "light",
              beforeTokenId: fixtureIds.release,
              afterTokenId: otherTarget.id,
            },
          ],
        },
      ],
    };
    expect(validate(repair, tokens, tokenTypes, [invalidReference])).toMatchObject({
      success: true,
      references: [{ ...reference, referencedTokenId: otherTarget.id }],
    });
  });

  it("allows clearing an existing unsupported reference to repair the final state", () => {
    const invalidReference: TokenReference = {
      ...reference,
      slot: "fontSize",
    };
    const repair: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          references: [
            {
              slot: "fontSize",
              beforeTokenId: baseColorToken.id,
              afterTokenId: null,
            },
          ],
        },
      ],
    };
    expect(validate(repair, tokens, tokenTypes, [invalidReference])).toMatchObject({
      success: true,
      references: [],
    });
  });
  it("rejects empty batches", () => {
    expect(validate(emptyRequest)).toMatchObject({
      success: false,
      issues: [{ code: "no-changes", field: "changes" }],
    });
  });

  it("applies a parsed replacement and name change without mutating the snapshot", () => {
    const parsed = parseSaveStagedChangesRequest(replaceRequest);
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    const result = validate(parsed.value);
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.tokens.find((token) => token.id === modeToken.id)).toEqual({
      ...modeToken,
      name: "background",
    });
    expect(result.references).toEqual([
      { ...reference, referencedTokenId: otherTarget.id },
    ]);
    expect(tokens[0]).toEqual(modeToken);
    expect(reference.referencedTokenId).toBe(baseColorToken.id);
  });

  it("applies creates and same-batch references", () => {
    const createdPrimitive: Token = {
      ...baseColorToken,
      id: "00000000-0000-4000-8000-00000000000d",
      name: "gray",
      value: { kind: "single", value: "#808080" },
    };
    const createdSemantic: Token = {
      ...modeToken,
      id: "00000000-0000-4000-8000-00000000000e",
      name: "muted",
    };
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "create",
          tokenId: createdPrimitive.id,
          tokenTypeId: createdPrimitive.tokenTypeId,
          name: createdPrimitive.name,
          value: createdPrimitive.value,
          references: [],
        },
        {
          operation: "create",
          tokenId: createdSemantic.id,
          tokenTypeId: createdSemantic.tokenTypeId,
          name: createdSemantic.name,
          value: createdSemantic.value,
          references: [
            {
              slot: "light",
              beforeTokenId: null,
              afterTokenId: createdPrimitive.id,
            },
          ],
        },
      ],
    });

    expect(result).toMatchObject({
      success: true,
      tokens: expect.arrayContaining([
        expect.objectContaining({ id: createdPrimitive.id, cssVar: null }),
        expect.objectContaining({ id: createdSemantic.id, cssVar: null }),
      ]),
      references: expect.arrayContaining([
        expect.objectContaining({
          referencingTokenId: createdSemantic.id,
          referencedTokenId: createdPrimitive.id,
          slot: "light",
        }),
      ]),
    });
  });

  it("allows semantic creates with unset references", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "create",
          tokenId: "00000000-0000-4000-8000-00000000000d",
          tokenTypeId: semanticTokenType.id,
          name: "unset",
          value: { kind: "modes" },
          references: [],
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects create IDs, token types, and final token fields that are invalid", () => {
    const createId = "00000000-0000-4000-8000-00000000000d";
    const create = {
      operation: "create" as const,
      tokenId: createId,
      tokenTypeId: primitiveTokenType.id,
      name: "new token",
      value: { kind: "single" as const, value: "#123" },
      references: [],
    };
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [{ ...create, tokenId: baseColorToken.id }],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-token" }),
      ]),
    });
    expect(
      validate(
        {
          projectId: fixtureIds.project,
          changes: [create],
        },
        tokens,
        [{ ...primitiveTokenType, projectId: fixtureIds.release }],
      ),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "wrong-project", field: "tokenTypeId" }),
      ]),
    });
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [{ ...create, name: "Invalid Name" }],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "invalid-name", field: "name" }),
      ]),
    });
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [{ ...create, value: { kind: "modes" as const } }],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "invalid-value", field: "value.kind" }),
      ]),
    });
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [
          {
            ...create,
            value: { kind: "single", value: "var(--other)" },
          },
        ],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "invalid-value",
          field: "value.value",
        }),
      ]),
    });
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [{ ...create, name: baseColorToken.name }],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-css-variable" }),
      ]),
    });
  });

  it("deletes an unreferenced token with its expected state", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "delete",
          tokenId: otherTarget.id,
          name: otherTarget.name,
          value: otherTarget.value,
          references: [],
        },
      ],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.tokens).not.toContainEqual(
        expect.objectContaining({ id: otherTarget.id }),
      );
    }
  });

  it("deletes a referenced token only with all incoming clears", () => {
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "delete",
          tokenId: baseColorToken.id,
          name: baseColorToken.name,
          value: baseColorToken.value,
          references: [],
        },
        {
          operation: "update",
          tokenId: modeToken.id,
          references: [
            {
              slot: "light",
              beforeTokenId: baseColorToken.id,
              afterTokenId: null,
            },
          ],
        },
      ],
    };
    const result = validate(request);
    expect(result).toMatchObject({ success: true, references: [] });
    if (result.success) {
      expect(result.tokens).not.toContainEqual(
        expect.objectContaining({ id: baseColorToken.id }),
      );
    }

    expect(
      validate({
        ...request,
        changes: [request.changes[0]!],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "missing-referenced-token",
          referencedTokenId: baseColorToken.id,
        }),
      ]),
    });
  });

  it("checks delete optimistic state and all outgoing references", () => {
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "delete",
          tokenId: modeToken.id,
          name: modeToken.name,
          value: modeToken.value,
          references: [
            {
              slot: "light",
              beforeTokenId: baseColorToken.id,
              afterTokenId: null,
            },
          ],
        },
      ],
    };
    expect(validate(request)).toMatchObject({ success: true });
    expect(
      validate({
        ...request,
        changes: [
          {
            ...request.changes[0],
            name: "stale",
            value: { kind: "single", value: "stale" },
            references: [],
          },
        ],
      } as SaveStagedChangesRequest),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "conflict", field: "name" }),
        expect.objectContaining({ code: "conflict", field: "value" }),
        expect.objectContaining({ code: "conflict", field: "references.light" }),
      ]),
    });
  });

  it("rejects duplicate operation IDs before building final state", () => {
    expect(
      validate({
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "delete",
            tokenId: otherTarget.id,
            name: otherTarget.name,
            value: otherTarget.value,
            references: [],
          },
          {
            operation: "update",
            tokenId: otherTarget.id,
            references: [],
          },
        ],
      }),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "duplicate-token" }),
      ]),
    });
  });

  it("allows deleting a reference source and target in the same batch", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "delete",
          tokenId: baseColorToken.id,
          name: baseColorToken.name,
          value: baseColorToken.value,
          references: [],
        },
        {
          operation: "delete",
          tokenId: modeToken.id,
          name: modeToken.name,
          value: modeToken.value,
          references: [
            {
              slot: "light",
              beforeTokenId: baseColorToken.id,
              afterTokenId: null,
            },
          ],
        },
      ],
    });
    expect(result).toMatchObject({ success: true, references: [] });
  });

  it("assigns and clears independently while retaining untouched slots", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          references: [
            { slot: "light", beforeTokenId: baseColorToken.id, afterTokenId: null },
            { slot: "dark", beforeTokenId: null, afterTokenId: otherTarget.id },
          ],
        },
      ],
    });
    expect(result).toMatchObject({
      success: true,
      references: [{ ...reference, slot: "dark", referencedTokenId: otherTarget.id }],
    });
  });

  it("rejects explicit no-ops and still checks expected state", () => {
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          name: { before: modeToken.name, after: modeToken.name },
          references: [
            {
              slot: "light",
              beforeTokenId: baseColorToken.id,
              afterTokenId: baseColorToken.id,
            },
            { slot: "dark", beforeTokenId: null, afterTokenId: null },
          ],
        },
      ],
    };
    expect(validate(request)).toMatchObject({
      success: false,
      issues: [{ code: "no-changes", field: "changes" }],
    });
    expect(validate(request, tokens, tokenTypes, [])).toMatchObject({
      success: false,
      issues: [{ code: "conflict", field: "references.light" }],
    });
  });

  it("reports all stale before values and does not return a proposed state", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          name: { before: "stale", after: "new" },
          value: { before: { kind: "single", value: "x" }, after: { kind: "modes" } },
          references: [
            { slot: "light", beforeTokenId: null, afterTokenId: otherTarget.id },
          ],
        },
      ],
    });
    expect(result).toMatchObject({
      success: false,
      issues: [
        { code: "conflict", field: "name" },
        { code: "conflict", field: "value" },
        { code: "conflict", field: "references.light" },
      ],
    });
    expect(result).not.toHaveProperty("tokens");
  });

  it("compares UUIDs case-insensitively", () => {
    const source = { ...modeToken, id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" };
    const target = { ...baseColorToken, id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
    const replacement = { ...otherTarget, id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" };
    const projectReference = {
      ...reference,
      referencingTokenId: source.id,
      referencedTokenId: target.id,
    };
    const result = validate(
      {
        projectId: fixtureIds.project.toUpperCase(),
        changes: [
          {
            operation: "update" as const,
            tokenId: source.id.toUpperCase(),
            references: [
              {
                slot: "light",
                beforeTokenId: target.id.toUpperCase(),
                afterTokenId: replacement.id.toUpperCase(),
              },
            ],
          },
        ],
      },
      [source, target, replacement],
      tokenTypes,
      [projectReference],
    );
    expect(result).toMatchObject({
      success: true,
      references: [{ ...projectReference, referencedTokenId: replacement.id }],
    });
  });

  it("rejects missing and cross-project source tokens", () => {
    expect(
      validate({
        ...replaceRequest,
        changes: [{ ...replaceRequest.changes[0]!, tokenId: fixtureIds.release }],
      }),
    ).toMatchObject({
      success: false,
      issues: [{ code: "missing-token" }],
    });
    expect(
      validate(replaceRequest, [
        { ...modeToken, projectId: fixtureIds.release },
        baseColorToken,
        otherTarget,
      ]),
    ).toMatchObject({
      success: false,
      issues: [{ code: "wrong-project" }],
    });
  });

  it("rejects missing, self, cross-project and incompatible targets", () => {
    const withTarget = (afterTokenId: string): SaveStagedChangesRequest => ({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          references: [{ slot: "light", beforeTokenId: baseColorToken.id, afterTokenId }],
        },
      ],
    });
    expect(validate(withTarget(fixtureIds.release))).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "missing-referenced-token" }),
      ]),
    });
    expect(validate(withTarget(modeToken.id))).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "self-reference" }),
      ]),
    });
    expect(
      validate(withTarget(otherTarget.id), [
        modeToken,
        baseColorToken,
        { ...otherTarget, projectId: fixtureIds.release },
      ]),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "wrong-project" }),
      ]),
    });
    const spacingType: TokenType = {
      ...primitiveTokenType,
      id: fixtureIds.component,
      category: "spacing",
    };
    expect(
      validate(
        withTarget(otherTarget.id),
        [modeToken, baseColorToken, { ...otherTarget, tokenTypeId: spacingType.id }],
        [...tokenTypes, spacingType],
      ),
    ).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "incompatible-referenced-token-type" }),
      ]),
    });
  });

  it("checks clear operations against the source's supported slots", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: baseColorToken.id,
          references: [{ slot: "value", beforeTokenId: null, afterTokenId: null }],
        },
      ],
    });
    expect(result).toMatchObject({
      success: false,
      issues: [{ code: "unsupported-slot", field: "references.value" }],
    });
  });

  it("rejects assignments to unsupported slots and primitive sources", () => {
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          references: [
            { slot: "fontSize", beforeTokenId: null, afterTokenId: baseColorToken.id },
          ],
        },
        {
          operation: "update" as const,
          tokenId: baseColorToken.id,
          references: [
            { slot: "value", beforeTokenId: null, afterTokenId: otherTarget.id },
          ],
        },
      ],
    };
    expect(validate(request)).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "unsupported-slot", tokenId: modeToken.id }),
        expect.objectContaining({
          code: "invalid-referencing-token-kind",
          tokenId: baseColorToken.id,
        }),
      ]),
    });
  });

  it("rejects duplicate assigned typography class names in the final state", () => {
    const semanticType: TokenType = {
      ...semanticTokenType,
      id: "00000000-0000-4000-8000-000000000020",
      category: "typography",
    };
    const fontSizeType: TokenType = {
      ...primitiveTokenType,
      id: "00000000-0000-4000-8000-000000000021",
      category: "typography",
      name: "font-size",
    };
    const existing: Token = {
      ...modeToken,
      id: "00000000-0000-4000-8000-000000000022",
      tokenTypeId: semanticType.id,
      name: "body",
      value: { kind: "typography" },
    };
    const created: Token = {
      ...existing,
      id: "00000000-0000-4000-8000-000000000023",
    };
    const size: Token = {
      ...baseColorToken,
      id: "00000000-0000-4000-8000-000000000024",
      tokenTypeId: fontSizeType.id,
      name: "body-size",
      value: { kind: "single", value: "16px" },
    };
    const result = validate(
      {
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "create",
            tokenId: created.id,
            tokenTypeId: semanticType.id,
            name: "body",
            value: { kind: "typography" },
            references: [
              { slot: "fontSize", beforeTokenId: null, afterTokenId: size.id },
            ],
          },
        ],
      },
      [existing, size],
      [semanticType, fontSizeType],
      [
        {
          projectId: fixtureIds.project,
          referencingTokenId: existing.id,
          referencedTokenId: size.id,
          slot: "fontSize",
        },
      ],
    );

    expect(result).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "duplicate-typography-class-name",
          tokenId: created.id,
          field: "name",
        }),
      ]),
    });
  });

  it("checks typography targets against the specific primitive type for each slot", () => {
    const semanticType: TokenType = {
      ...semanticTokenType,
      category: "typography",
    };
    const fontSizeType: TokenType = {
      ...primitiveTokenType,
      category: "typography",
      name: "font-size",
    };
    const fontWeightType: TokenType = {
      ...fontSizeType,
      id: fixtureIds.component,
      name: "font-weight",
    };
    const semantic: Token = { ...modeToken, value: { kind: "typography" } };
    const size: Token = { ...baseColorToken, value: { kind: "single", value: "16px" } };
    const weight: Token = {
      ...otherTarget,
      tokenTypeId: fontWeightType.id,
      value: { kind: "single", value: "400" },
    };
    const request: SaveStagedChangesRequest = {
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: semantic.id,
          references: [
            { slot: "fontSize", beforeTokenId: null, afterTokenId: size.id },
            { slot: "fontWeight", beforeTokenId: null, afterTokenId: weight.id },
          ],
        },
      ],
    };
    const types = [semanticType, fontSizeType, fontWeightType];
    expect(validate(request, [semantic, size, weight], types, []).success).toBe(true);
    const wrongTarget: SaveStagedChangesRequest = {
      ...request,
      changes: [
        {
          operation: "update" as const,
          tokenId: semantic.id,
          references: [
            { slot: "fontSize", beforeTokenId: null, afterTokenId: weight.id },
          ],
        },
      ],
    };
    expect(validate(wrongTarget, [semantic, size, weight], types, [])).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "incompatible-referenced-token-type",
          field: "references.fontSize",
        }),
      ]),
    });
  });

  it("validates retained references against changed target values", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: baseColorToken.id,
          value: { before: baseColorToken.value, after: { kind: "modes" } },
          references: [],
        },
      ],
    });
    expect(result).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "invalid-value", tokenId: baseColorToken.id }),
        expect.objectContaining({
          code: "incompatible-referenced-token-type",
          tokenId: modeToken.id,
        }),
      ]),
    });
  });

  it("validates a clear and value change against the proposed source", () => {
    const result = validate({
      projectId: fixtureIds.project,
      changes: [
        {
          operation: "update" as const,
          tokenId: modeToken.id,
          value: { before: { kind: "modes" }, after: { kind: "single", value: "x" } },
          references: [
            { slot: "light", beforeTokenId: baseColorToken.id, afterTokenId: null },
          ],
        },
      ],
    });
    expect(result).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "invalid-value", field: "value.kind" }),
      ]),
    });
  });

  it("validates references against a target fixed elsewhere in the batch", () => {
    const brokenTarget: Token = { ...otherTarget, value: { kind: "modes" } };
    const result = validate(
      {
        projectId: fixtureIds.project,
        changes: [
          {
            operation: "update" as const,
            tokenId: modeToken.id,
            references: [
              {
                slot: "light",
                beforeTokenId: baseColorToken.id,
                afterTokenId: brokenTarget.id,
              },
            ],
          },
          {
            operation: "update" as const,
            tokenId: brokenTarget.id,
            value: {
              before: { kind: "modes" },
              after: { kind: "single", value: "#000" },
            },
            references: [],
          },
        ],
      },
      [modeToken, baseColorToken, brokenTarget],
    );
    expect(result).toMatchObject({
      success: true,
      references: [{ ...reference, referencedTokenId: brokenTarget.id }],
    });
  });

  it("rejects duplicate existing references and missing token types", () => {
    expect(
      validate(emptyRequest, tokens, tokenTypes, [reference, reference]),
    ).toMatchObject({
      success: false,
      issues: [{ code: "duplicate-reference" }],
    });
    expect(validate(replaceRequest, tokens, [primitiveTokenType])).toMatchObject({
      success: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "missing-token-type" }),
      ]),
    });
  });
});
