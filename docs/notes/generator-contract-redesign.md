# Generator Contract Redesign

This document defines the product requirements, target contract, and implementation plan for changing generated `tokens.json` from a flat token array to a token-type hierarchy. It owns the generated artifact contract; it does not define staged editing or the staged-view UI.

Find relevant reads in:

- [Token create and delete](./token-create-and-delete.md) for the staged lifecycle that produces the graph used by generation.
- [JSON staged view](./json-staged-view.md) for the Workbench preview of this output.
- [Published release API contract](../database/published-release-api.md) for the unchanged signed snapshot consumed by the generator.

## Status

The current implementation is `tokens.json` schema version 1. It renders a flat `tokens` array sorted by token ID. The redesigned artifact is planned as schema version 2.

The signed published-release response remains unchanged. The redesign changes how the downloaded normalized token graph is rendered into `tokens.json`; it does not require a database migration or a `PublishedReleaseResponse` API migration.

## Product Requirements

1. Make category and token-type hierarchy explicit in `tokens.json`.
2. Render tokens as children of their owning token type.
3. Preserve token-type IDs and parent relationships for stable machine lookup.
4. Keep the output deterministic for equivalent release snapshots.
5. Keep CSS variable and semantic-reference resolution behavior unchanged.
6. Prevent the staged preview from duplicating a second interpretation of the generator.
7. Represent the contract change with a generated-document schema version bump.

## Non-goals

- Changing `tokens.css`.
- Changing the published-release HTTP or signing contract.
- Changing the database token or token-type schema.
- Making token types mutable in the Workbench as part of this work.
- Adding source-code component or template generation.
- Adding publish-time release metadata to staged previews.

## Current Contract

The current renderer in `packages/generator/src/tokens-json.ts` produces:

```json
{
  "schemaVersion": 1,
  "release": {
    "id": "release-id",
    "version": "1",
    "publishedAt": "2026-01-01T00:00:00.000Z"
  },
  "tokens": [
    {
      "id": "token-id",
      "name": "neutral-0",
      "cssVar": "--base-neutral-0",
      "category": "color",
      "type": "Base",
      "kind": "primitive",
      "value": {
        "kind": "single",
        "value": "oklch(98.5% 0 0)"
      }
    }
  ]
}
```

Current implementation facts:

- `GeneratedTokenDocument.tokens` is a flat `GeneratedToken[]`.
- Tokens are sorted by token ID.
- `category`, `type`, and `kind` are repeated on every token.
- Token-type `id` and `parentTypeId` are not emitted.
- Semantic references are resolved to generated CSS aliases such as `var(--base-neutral-0)`.
- Unset `modes` and `typography` fields are omitted.
- Legacy release `cssVar` values are ignored and regenerated.

## Target Contract

### Top-level shape

```json
{
  "schemaVersion": 2,
  "release": {
    "id": "release-id",
    "version": "2",
    "publishedAt": "2026-01-02T00:00:00.000Z"
  },
  "categories": [
    {
      "category": "color",
      "tokenTypes": [
        {
          "id": "token-type-base-id",
          "parentTypeId": null,
          "name": "Base",
          "kind": "primitive",
          "tokens": [
            {
              "id": "token-id",
              "name": "neutral-0",
              "cssVar": "--base-neutral-0",
              "value": {
                "kind": "single",
                "value": "oklch(98.5% 0 0)"
              }
            }
          ],
          "tokenTypes": [
            {
              "id": "token-type-content-id",
              "parentTypeId": "token-type-base-id",
              "name": "content",
              "kind": "semantic",
              "tokens": [],
              "tokenTypes": []
            }
          ]
        }
      ]
    }
  ]
}
```

### `GeneratedTokenDocumentV2`

```ts
type GeneratedTokenDocumentV2 = {
  schemaVersion: 2;
  release: {
    id: string;
    version: string;
    publishedAt: string;
  };
  categories: GeneratedTokenCategory[];
};

type GeneratedTokenCategory = {
  category: TokenCategory;
  tokenTypes: GeneratedTokenType[];
};

type GeneratedTokenType = {
  id: string;
  parentTypeId: string | null;
  name: string;
  kind: TokenKind;
  tokens: GeneratedNestedToken[];
  tokenTypes: GeneratedTokenType[];
};

type GeneratedNestedToken = {
  id: string;
  name: string;
  cssVar: string | null;
  value: GeneratedTokenValue;
};
```

### Why nested arrays are arrays

The contract uses arrays for categories, type children, and tokens rather than object keys. This avoids treating names as identifiers and supports stable machine lookup even if names are later renamed or duplicated under different parents.

- Category identity is represented by `category`.
- Token type identity is represented by `id`.
- Parent identity is represented by `parentTypeId`.
- Token identity is represented by `id`.

### Type hierarchy rules

1. Every category containing at least one token type is emitted once.
2. Every token type belonging to the category is emitted once.
3. A type appears under its direct `parentTypeId`.
4. Root types use `parentTypeId: null` and appear in `category.tokenTypes`.
5. Child types appear in their parent's `tokenTypes`.
6. Parent and child must have the same category.
7. Cycles, missing parents, cross-category parents, and duplicate type IDs are fatal generation errors.
8. Empty token types remain in the hierarchy with `tokens: []`.
9. Token type hierarchy is independent from token reference edges.

Empty types are retained because type hierarchy is part of the generated contract, and omitting an empty parent would change the hierarchy shape for consumers and the Workbench navigation.

### Token value rules

These remain unchanged from schema version 1:

- Primitive values are `{ kind: "single", value }`.
- Semantic single-reference values resolve to `{ kind: "single", value }` when a reference exists. If the reference is unset, the generator retains the semantic token's stored literal `value`; a newly created unset semantic token starts with `value: ""`.
- Modes values emit only assigned `light` and `dark` aliases.
- Typography values emit only assigned `fontSize`, `fontWeight`, and `lineHeight` aliases.
- `cssVar` remains generated from token type hierarchy and token name.
- Semantic typography uses `cssVar: null`.

### Release metadata

Published `tokens.json` keeps the existing `release` object:

- `id`
- `version`
- `publishedAt`

These values remain excluded from the Staged View preview because they are created during publish. Preview rendering uses a separate generator entry point that accepts resolved tokens and token types but does not fabricate release metadata.

## Compatibility

This is a breaking artifact contract change:

- `GENERATED_TOKEN_SCHEMA_VERSION` changes from `1` to `2`.
- Root field `tokens` is replaced by `categories`.
- Token `category`, `type`, and `kind` move to hierarchy ancestors.
- Token type `id`, `parentTypeId`, and child `tokenTypes` become part of the artifact.
- Published release response schema version remains unchanged.

The CLI must continue to verify and generate from `PublishedReleaseResponse`; it does not need a new API schema version. Consumers of generated `tokens.json` must switch to schema 2. No fallback inference between schema versions should be added to the renderer.

Existing published releases remain immutable. If a release snapshot created before the category invariant contains a cross-category parent, the published-release API continues to return its signed graph unchanged and the generator rejects it with a hierarchy validation error. The system does not silently repair, rewrite, or re-sign an existing release. A corrected graph can be published as a new release.

## Generator Design

### Keep normalization and release rendering separate

The generator should expose two rendering layers:

```ts
buildGeneratedTokenDocument(
  tokenTypes: readonly TokenType[],
  resolvedTokens: readonly ResolvedGeneratedToken[],
): GeneratedTokenPayloadV2;

renderTokensJson(
  release: PublishedReleaseResponse,
  resolvedTokens: readonly ResolvedGeneratedToken[],
): string;
```

`ResolvedGeneratedToken` retains `tokenTypeId` as internal placement metadata in addition to the resolved generated token fields. `tokenTypeId` is not emitted in `GeneratedNestedToken`.

Token type hierarchy depth is limited to 100 parent edges, with a root type at depth 0. Mutation validation, publication, signed-envelope parsing, and generation enforce the same limit. This keeps hierarchy construction and JSON serialization below recursive stack limits. Existing signed releases beyond the limit remain unchanged and are rejected during parsing or generation with an explicit hierarchy validation error.

`buildGeneratedTokenDocument` is the preview-safe core. It builds the hierarchy and normalized token payload without release metadata. `renderTokensJson` adds release metadata and serializes the published artifact.

The exact helper name may change during implementation, but the separation is required.

### Required reference-resolution change

`resolveTokenReferences` currently produces flat `GeneratedToken` objects containing `category`, `type`, and `kind`. Schema 2 still needs this flat resolved representation internally, because resolution and CSS generation consume one token row at a time.

The resolved internal model must also retain `tokenTypeId`. It must not be inferred from a token type's display name because names can collide or change.

Do not mutate the signed release graph. Build the nested document after reference resolution:

```text
PublishedReleaseResponse
  -> buildTokenGraphIndex
  -> resolveTokenReferencesFromIndex
  -> flat resolved tokens
  -> build hierarchy payload
  -> JSON/CSS output
```

`tokens.css` continues to consume the flat resolved token list and its current sorting rules.

### Deterministic ordering

Use one documented comparator at each array level:

1. Categories: existing Workbench category order `color`, `typography`, `spacing`, `radius`, `shadow`, `motion`; unknown categories fail before ordering.
2. Sibling token types: `name` ascending with `id` ascending as tie-breaker.
3. Tokens within a type: token `id` ascending.
4. Object property order: fixed by explicit object construction.

The renderer must produce byte-identical output when token types, tokens, and references arrive in a different order.

## Validation

The generator must fail before serialization when:

- a token type ID is duplicated;
- a token references a missing token type;
- a token type parent is missing;
- a token type has a parent in another category;
- a hierarchy cycle exists;
- a token is assigned more than once;
- token type category or kind is unsupported;
- resolved CSS variables collide;
- a required published release field is missing;

Existing reference validation remains authoritative:

- source and target belong to the same project;
- primitive tokens cannot be reference sources;
- semantic tokens can reference only compatible primitive targets;
- slots must be supported by category and kind;
- unset slots are valid and omitted from generated value fields.

## Implementation Steps

The implementation should preserve the existing resolution pipeline. The hierarchy is built after flat token reference resolution and is validated independently from reference resolution.

### Phase 1: Define schema 2 types and fixtures

Files:

- `packages/generator/src/types.ts`
- `packages/generator/test/fixtures/release.ts`
- `packages/generator/test/tokens-json.test.ts`

Steps:

1. Add schema 2 generated document and nested type types.
2. Add a canonical inline snapshot for the expected hierarchy.
3. Preserve the flat resolved `GeneratedToken` type for internal generation, and add internal `tokenTypeId` placement metadata.
4. Change `GENERATED_TOKEN_SCHEMA_VERSION` to `2`.

Exit criteria:

- The target contract is represented by TypeScript.
- A fixture includes parent, child, primitive, semantic, and empty type nodes.
- The expected output clearly shows category and type ancestry.
- Internal resolved tokens retain `tokenTypeId`; the nested token object does not emit it.

### Phase 2: Build hierarchy payload

Files:

- `packages/generator/src/tokens-json.ts`
- `packages/generator/src/token-graph.ts` if shared hierarchy helpers are introduced
- `packages/generator/test/token-graph.test.ts`
- `packages/generator/test/tokens-json.test.ts`

Steps:

1. Index token types by ID and group resolved tokens by `tokenTypeId`.
2. Validate duplicate IDs, missing or cross-category parents, and hierarchy cycles in the graph or hierarchy builder.
3. Build each category from root types.
4. Recursively attach child type nodes.
5. Normalize nested token values and remove repeated `category`, `type`, and `kind` fields from token objects.
6. Apply deterministic comparators.

Exit criteria:

- Every token type appears exactly once.
- Empty types are retained.
- A cross-category parent, missing parent, duplicate ID, and cycle fail deterministically.
- Input ordering does not change bytes.

### Phase 3: Separate preview-safe payload from release rendering

Files:

- `packages/generator/src/tokens-json.ts`
- `packages/generator/src/generator.ts`

Steps:

1. Export a preview-safe payload builder that accepts token types and flat resolved tokens.
2. Keep published release metadata only in `renderTokensJson`.
3. Continue to reject draft releases in published rendering.
4. Ensure Workbench preview can adapt `TokenGraphViewModel` data into the generator input and use the same hierarchy builder without recreating reference resolution, CSS variable derivation, or hierarchy sorting.
5. Keep release objects and publish-only timestamps entirely outside the preview adapter.

Exit criteria:

- Preview generation requires no release object.
- Published output still requires a published release.
- Preview payload ordering and nested token values exactly match published payload.

### Phase 4: Update CLI and contract tests

Files:

- `packages/generator/test/generator.test.ts`
- `packages/generator/test/full-release.integration.test.ts`
- `apps/cli/test/generate.integration.test.ts`
- `apps/cli/test/generate.test.ts`

Steps:

1. Update generated snapshots and assertions to schema 2.
2. Verify `tokens.css` is unchanged for the same release graph.
3. Verify semantic aliases still point to generated primitive CSS variables.
4. Verify the CLI writes only the expected `tokens.json` and `tokens.css` artifacts.
5. Keep the release download and signature tests unchanged.

Exit criteria:

- Existing releases generate deterministic schema 2 `tokens.json`.
- `tokens.css` remains byte-identical for equivalent inputs.
- CLI overwrite and rollback behavior remains green.

## Required Test Cases

1. Root primitive type with child semantic type.
2. Multi-level semantic type hierarchy.
3. Empty token type at root and below another type.
4. Same type name under different parents.
5. Missing parent and cross-category parent.
6. Hierarchy cycle.
7. Input arrays reversed with byte-identical output.
8. Semantic token whose resolved alias changes after a primitive rename.
9. Modes and typography tokens with unset slots.
10. Semantic typography `cssVar: null`.
11. Published render with a draft release rejects.
12. Preview builder succeeds without release metadata.

## Verification Commands

```bash
npm run test --workspace @repo/generator
npm run test --workspace @jin_kim/dso-cli
npm run check-types --workspace @repo/generator
npm run check-types --workspace @jin_kim/dso-cli
```

## Acceptance Criteria

- `tokens.json` uses schema version 2 and a nested category/token-type hierarchy.
- Every token belongs to exactly one token-type node.
- Every token type appears once, including empty types.
- Generated aliases and `tokens.css` behavior are unchanged.
- Equivalent input snapshots produce byte-identical JSON.
- Staged preview can render the payload without fabricated release metadata.
- The signed published-release API contract remains unchanged.
