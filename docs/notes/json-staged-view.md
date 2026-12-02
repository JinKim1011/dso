# JSON Staged View

This document defines the Workbench staged-review product requirements and implementation plan for replacing row-based BEFORE/AFTER panels with one read-only generated JSON diff. It owns review, navigation, highlighting, and discard UX.

Find relevant reads in:

- [Generator contract redesign](./generator-contract-redesign.md) for the hierarchical generated JSON payload and preview-safe renderer.
- [Token create and delete](./token-create-and-delete.md) for staged create/update/delete operations, impact groups, and publish reconciliation.
- [Workbench local development](../database/workbench-local-development.md) for local execution.

## Status

The current staged view shows a token list on the left and a selected token's field-level BEFORE/AFTER detail on the right. The JSON staged view is planned.

Implementation starts after the hierarchy-aware generator payload and token create/delete staged model are available.

## Product Requirements

1. Replace row-level BEFORE/AFTER detail components with one read-only unified JSON diff.
2. Show generated JSON content only. No field editing occurs in staged view.
3. Keep before and after in one merged code pane, not split panes.
4. Show category and token type as fixed two-level navigation on the left.
5. Show only generated JSON objects affected by the staged draft.
6. Use gutter actions for discard.
7. Preserve grouped discard for one user action that creates multiple staged changes.
8. Exclude publish-time release metadata from staged preview.
9. If generation fails, show no partial JSON preview.

## Non-goals

- Editing token JSON directly.
- Showing `tokens.css`.
- Displaying historical published releases.
- Split before/after viewers.
- Per-field discard for name, one reference slot, or one JSON property.
- Independent discard of an automatically generated impact-group member.
- Reordering generated JSON solely for navigation.

## Input and Output

The staged view derives two payloads:

```text
baseModel -> generated hierarchy payload -> before JSON
draftModel -> generated hierarchy payload -> after JSON
```

Both payloads use the same preview-safe hierarchy builder specified in the generator contract redesign. The view must not recreate reference resolution, CSS variable derivation, or hierarchy sorting in React components.

Preview input:

```ts
type StagedJsonPreviewInput = {
  baseModel: TokenGraphViewModel;
  draftModel: TokenGraphViewModel;
};
```

Preview output:

```ts
type StagedJsonPreview = {
  beforeText: string;
  afterText: string;
  lines: StagedJsonDiffLine[];
  navigation: StagedJsonNavigationCategory[];
  changeGroups: StagedJsonChangeGroup[];
};
```

The preview document contains `schemaVersion` and `categories`. It intentionally omits the published artifact's `release` object because `release.id`, `release.version`, and `release.publishedAt` are assigned when publish runs.

## Information Architecture

### Layout

```text
+----------------------+-----------------------------------------+
| changed category     | unified read-only JSON diff             |
|   changed type       |  - removed lines                        |
|   changed type       |  + added lines                          |
|                      |    unchanged context                    |
| changed category     |  ↺ gutter discard actions                |
|   changed type       |                                         |
+----------------------+-----------------------------------------+
```

Header behavior remains:

- back to token graph;
- `DISCARD ALL`;
- `PUSH ALL`;
- stale-draft and publish errors;
- changed-count tooltip;
- disabled controls while publishing or while outcome is unknown.

### Left navigation

The left menu has exactly two visible depths:

```text
category
  token type
```

Token type hierarchy can be deeper in generated JSON, but the navigation remains two-level:

- category is depth 1;
- the changed type is depth 2;
- a descendant's full type path may be shown as secondary text or tooltip, for example `surface / interactive`.

Use token type IDs as item identity. Do not group solely by displayed type name.

Only a category or type whose generated token output changed is visible.

### Generated-output-based membership

Navigation is derived from the JSON result, not from the raw operation list.

Examples:

- Renaming a primitive includes the primitive type because its token object changed.
- Renaming a primitive also includes semantic types whose resolved alias changed.
- Deleting a primitive includes the deleted primitive type and every affected semantic type.
- Clearing only one semantic reference includes that semantic type.
- An operation that normalizes back to the base state is absent.

Types that have unchanged generated tokens are not shown.

## Unified Diff Behavior

### Rendering mode

The renderer uses a single merged code pane:

```diff
  {
    "id": "token-id",
-   "name": "neutral-0",
+   "name": "gray-0",
-   "cssVar": "--base-neutral-0",
+   "cssVar": "--base-gray-0",
    "value": {
      "kind": "single",
      "value": "oklch(98.5% 0 0)"
    }
  }
```

Rules:

- Unchanged lines have no diff prefix and standard syntax color.
- Removed lines are prefixed with `-`.
- Added lines are prefixed with `+`.
- Removal and addition backgrounds remain visually distinct.
- The user cannot edit, select content to write, or paste into the viewer.
- Copying displayed text is allowed.
- Horizontal scrolling is allowed for long lines.
- JSON syntax highlighting is read-only.
- The content remains monospaced and aligned.

### Diff unit

Diff at line level, after deterministic pretty-printing both payloads.

Changed properties inside one token produce one removed/addition hunk. Unchanged properties may remain as context. The default renderer does not show every unchanged line when the full payload is large; use bounded context around changed lines with expandable gaps only if implementation requires virtualization.

### Ordering

The diff uses generator output ordering exactly. The viewer must not reorder:

- categories;
- token type siblings;
- child token types;
- tokens within a type.

This guarantees that the preview structure matches the generated schema 2 payload.

## Navigation and Focus

Clicking a category moves focus to the first changed generated token within that category.

Clicking a token type:

1. Moves focus to the first changed token owned by that exact `tokenTypeId`.
2. Highlights all visible changed token objects belonging to that type.
3. Does not collapse or regroup the JSON into a separate type-only pane.
4. May expose previous/next controls if the same type has multiple separated changes.

Because JSON is hierarchical in schema 2, a type's own `tokens` array is contiguous within its node. Child type nodes appear separately after the parent's token list.

### Stable anchors

An anchor contains:

```ts
type JsonTokenAnchor = {
  tokenId: string;
  tokenTypeId: string;
  category: TokenCategory;
  beforeRange?: { startLine: number; endLine: number };
  afterRange?: { startLine: number; endLine: number };
  diffStartLine: number;
};
```

Do not navigate by token name. Names can change and may be duplicated. The stable token ID and token type ID are authoritative.

The hierarchy renderer should expose anchor metadata while normalizing the payload. A fallback string search for `"id": "..."` is acceptable only in tests or a prototype, not as the primary navigation mechanism.

## Change Groups and Discard

### Change-group model

The staged model remains the source of persistence operations. The JSON viewer derives a source group for every actionable generated change.

```ts
type StagedJsonChangeGroup = {
  id: string;
  sourceTokenId: string;
  sourceTokenTypeId: string;
  operation: "create" | "update" | "delete";
  operationTokenIds: string[];
  affectedTokenIds: string[];
};
```

Examples:

- Ordinary name update: one direct source token, one operation token.
- Primitive delete: deleted primitive plus semantic reference-clear updates.
- Primitive rename: primitive update is the source; semantic alias-only diffs are affected but not separate staged operations.
- Semantic reference change: source semantic token is directly discardable.

### Gutter action

Discard is shown as a small gutter action next to the source change hunk.

```text
↺  -  "name": "old"
   +  "name": "new"
```

The gutter action is associated with the source group, not with an individual JSON property.

For a primitive delete impact group:

- the source delete object receives the gutter action;
- affected semantic token diffs are visually linked to the source;
- affected semantic diffs do not receive independent discard actions;
- discarding the source restores the primitive and every generated reference clear.

For an indirect alias change caused by primitive rename:

- the primitive source object receives the gutter action;
- semantic alias differences explain that they are generated from the source change;
- the semantic alias difference cannot be discarded independently.

### Discard behavior

- Create group: remove the draft-only token.
- Update group: restore direct submitted fields for the group's source changes.
- Delete group: restore the deleted token and generated reference clears.
- Whole-group discard must preserve unrelated later edits made to affected tokens.

`DISCARD ALL` resets the full draft model.

## UI Simplification

The JSON staged view replaces:

- `StagedFilter`
- row/category filter tabs;
- token row list and row selection;
- `StagedRowDetail`;
- `StagedRowDetailValue`;
- `StagedRowDetailReferences`;
- BEFORE/AFTER tags;
- row-specific keyboard navigation.

It retains:

- staged header actions;
- changed count;
- stale draft state;
- draft-load error state;
- publish error toast;
- unknown-outcome protection.

## Preview Failure Behavior

Generation failures do not render partial JSON.

If base or draft payload generation throws:

1. Do not replace the previous successful state with success-shaped JSON.
2. Hide the code viewer.
3. Render a neutral placeholder:
   - `Preview unavailable`
   - `Resolve the staged error before reviewing the generated JSON.`
4. Display the actionable error through the existing toast mechanism.
5. Keep `PUSH ALL` disabled until preview generation succeeds.

No per-object error overlay is required. Staged errors are token/data errors rather than presentation errors.

Expected failure categories:

- invalid reference ID;
- duplicate generated CSS variable;
- hierarchy defect;
- unsupported token category/type shape;
- invalid staged token value;
- generator error while resolving aliases.

## Performance and Virtualization

The first implementation may render the full preview if project seed size remains manageable. The preview pipeline should nevertheless return line and anchor arrays once and memoize them by `baseModel` and `draftModel`.

If full rendering becomes slow:

1. virtualize diff lines;
2. retain the full text for copy/download behavior only in memory;
3. preserve line numbers and anchor-to-line lookup;
4. never re-run generator resolution per visible line.

Do not truncate the preview semantically. Truncation would make the navigation and generated output misleading.

## Data and Component Structure

Suggested separation:

```text
apps/workbench/features/tokens/
  model/staged/
    staged-json-preview.ts
    staged-json-diff.ts
    staged-json-navigation.ts
    staged-json-groups.ts
  components/staged/
    staged-json-view.tsx
    staged-json-navigation.tsx
    staged-json-diff.tsx
    staged-json-gutter-action.tsx
  views/staged/
    staged-view.tsx
```

These are suggested locations, not required file names. Keep hierarchy payload construction in `@repo/generator`, not in `staged-json-preview.ts`.

Recommended view model:

```ts
type StagedJsonDiffLine = {
  kind: "context" | "add" | "remove";
  text: string;
  beforeLine: number | null;
  afterLine: number | null;
  tokenId?: string;
  tokenTypeId?: string;
  category?: TokenCategory;
  changeGroupId?: string;
};
```

The diff engine should be isolated from React. Its input is two strings and source anchor metadata; its output is the line model above.

## Implementation Steps

### Phase 1: Preview payload adapter

Dependencies:

- generator hierarchy contract is complete;
- preview-safe builder exists.

Scope:

- Convert `baseModel` to normalized token types, tokens, and references.
- Convert `draftModel` likewise.
- Resolve generated values through the generator.
- Produce preview payloads without `release`.
- Run both conversions as one memoized computation.

Exit criteria:

- Preview uses the same values, aliases, CSS variables, hierarchy, and ordering as published generation.
- No preview-only release IDs or timestamps exist.
- Generator failure is represented as an explicit result.

### Phase 2: Diff model

Scope:

- Pretty-print before and after with deterministic formatting.
- Produce one unified line diff.
- Preserve line provenance and token/type/category anchors.
- Identify changed generated token IDs.
- Build category/type navigation.

Exit criteria:

- Add, update, and delete appear correctly in one pane.
- Renaming a primitive marks direct and indirect affected token objects.
- Reordering input arrays does not reorder the diff.
- Anchor focus resolves by ID.

### Phase 3: Change-group mapping

Dependencies:

- token create/delete impact groups exist.

Scope:

- Map staged operations and impact groups to generated JSON changes.
- Mark source versus indirect affected objects.
- Restrict gutter discard to source groups.
- Compute group-level discard.

Exit criteria:

- Primitive delete clear + delete uses one gutter action.
- Discard restores the whole impact group.
- Alias-only semantic diffs have no independent gutter discard.

### Phase 4: Navigation and viewer UI

Scope:

- Add two-level category/type navigation.
- Scroll and highlight changed objects.
- Replace row detail with unified code diff.
- Add read-only JSON syntax highlighting.
- Add gutter discard action.
- Keep header actions and existing errors.

Exit criteria:

- Only changed categories and types appear.
- Descendant token types remain usable from two-level navigation.
- Category/type click focuses the correct token object.
- No edit controls exist in code viewer.

### Phase 5: Failure and accessibility states

Scope:

- Preview placeholder and toast on generation failure.
- Empty staged state.
- Loading and large-project state if needed.
- Keyboard navigation between menu items.
- Accessible labels for category, type, and discard.
- Non-color-only diff indicators.

Exit criteria:

- Invalid preview never renders partial JSON.
- Added/removed lines remain distinguishable without color alone.
- Gutter action has an explicit accessible name.

### Phase 6: Remove obsolete row UI

Scope:

- Remove or leave unused only temporarily:
  - row detail components;
  - staged reference/value components;
  - row list;
  - category filter;
  - row keyboard navigation.

- Update tests to target JSON navigation and diff.

Exit criteria:

- Staged route has one source of review behavior.
- No dead staged-row components remain after migration tests are complete.

## Required Tests

### Diff tests

1. Primitive value update.
2. Primitive rename with indirect semantic alias updates.
3. Create token.
4. Delete unreferenced token.
5. Delete referenced primitive and clear multiple semantic slots.
6. Unset single, modes, and typography references.
7. Revert-to-base yields no changed navigation.
8. Same input serialization is deterministic.

### Navigation tests

1. Only changed categories appear.
2. Only changed token types appear.
3. Duplicate type names use distinct IDs.
4. Child type path remains identifiable at navigation depth 2.
5. Click focuses the first changed object by ID.
6. Multiple changed tokens under one type remain navigable.

### Gutter tests

1. Simple update discards only its direct group.
2. Primitive delete discards all reference clears.
3. Auto-generated semantic alias diff has no independent action.
4. Unrelated later edit survives group discard.

### Failure tests

1. Generator throws and JSON viewer disappears.
2. Placeholder and toast are shown.
3. `PUSH ALL` is disabled.
4. Fixing the error restores a complete preview.
5. No stale partial preview remains after failure.

## Verification Commands

```bash
npm run test --workspace @repo/generator
npm run test --workspace workbench
npm run check-types --workspace @repo/generator
npm run check-types --workspace workbench
npm run lint --workspace workbench
```

## Acceptance Criteria

- Staged review shows one read-only unified generated JSON diff.
- `release` metadata is absent from the preview.
- Category and token type navigation follows generated-output changes.
- Navigation uses stable IDs and generator ordering.
- Gutter discard operates on source groups, including delete impact groups.
- Indirect generated changes cannot be discarded independently.
- Invalid generation produces no partial preview.
- Preview and published generation use one hierarchy and resolution implementation.
