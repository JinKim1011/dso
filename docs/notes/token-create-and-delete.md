# Token Create and Delete

This document defines the product requirements, domain contract, persistence behavior, and implementation steps for creating and deleting design tokens in the Workbench. It owns staged token lifecycle behavior and depends on the hierarchy-aware generator contract.

Find relevant reads in:

- [Generator contract redesign](./generator-contract-redesign.md) for the generated hierarchy consumed by staged preview.
- [JSON staged view](./json-staged-view.md) for create/delete review, navigation, and discard UI.
- [Migration verification](../database/migration-verification.md) for database verification commands.
- [Workbench local development](../database/workbench-local-development.md) for local setup.

## Status

Existing token updates are implemented. Whole-token create and delete are planned.

Token create/delete must remain part of the existing staged publishing lifecycle:

```text
Workbench draft
  -> staged change request
  -> one project transaction
  -> release snapshot
  -> published release
```

There is no standalone token-save API and no database mutation before publish.

## Product Requirements

1. Add a token from a token-type node using that type's category, kind, and ID.
2. Delete a selected token from the token detail panel.
3. Stage create, update, and delete operations with existing draft persistence.
4. Show primitive deletion impacts and explicitly clear affected semantic references after confirmation.
5. Publish all token and reference mutations atomically.
6. Preserve the existing stable request-ID retry and unknown-outcome behavior.
7. Support unset semantic reference slots for all semantic value kinds.
8. Reconcile created and deleted tokens into Workbench base/draft state after publish.

## Non-goals

- Creating, renaming, moving, or deleting token types.
- Moving an existing token to another token type.
- Soft delete or an archived token state.
- Immediate database mutation from the detail panel.
- Database-level cascading reference deletion.
- Restoring deleted tokens from release history.
- Editing generated hierarchy JSON directly.

## Current Implementation Boundary

### Implemented

- `insertToken`, `listTokensByProjectId`, and `updateToken` exist in the token repository.
- Token references have set and delete repository operations.
- Staged publish validates existing-token name, value, and reference changes.
- Save, release creation, release snapshot, and publish happen in one project transaction.
- A stable `requestId` prevents duplicate publication on retry.
- The Workbench persists base and draft graph models in local storage.

### Missing

- A create/delete discriminated operation contract.
- Token deletion repository logic.
- Domain validation for a proposed state containing additions and removals.
- Draft add/delete actions.
- Diff detection for base-only and draft-only rows.
- Publish response data for deleted tokens.
- Creation/deletion reconciliation.
- Primitive deletion impact groups.
- Unset SAVE behavior for semantic single-reference tokens.

## UX Requirements

### Add token

The `aria-label="add-child-token"` action on a token-type node starts the create flow.

Required context:

```ts
type AddTokenContext = {
  tokenTypeId: string;
  category: TokenCategory;
  kind: TokenKind;
};
```

Flow:

1. Generate a client UUID.
2. Add a draft row to the selected token type.
3. Select the new row.
4. Open the existing token detail editor.
5. Save the editor values into `draftModel`.
6. Show the row as a created token in staged review.
7. On discard CREATE, remove only the draft-only row.

Initial values:

| Token type                          | Initial `TokenValue`            |
| ----------------------------------- | ------------------------------- |
| Primitive, any category             | `{ kind: "single", value: "" }` |
| Semantic color or shadow            | `{ kind: "modes" }`             |
| Semantic typography                 | `{ kind: "typography" }`        |
| Semantic spacing, radius, or motion | `{ kind: "single", value: "" }` |

The token's category and kind come from its token type. The user does not select them in the editor.

### Unset reference behavior

An unset semantic reference is a valid persisted state.

- `single`: `references.value` may be absent.
- `modes`: `references.light` and `references.dark` may be absent independently.
- `typography`: `references.fontSize`, `references.fontWeight`, and `references.lineHeight` may be absent independently.

Absence may be displayed as `unset` or `incomplete`, but it must not block SAVE or publish. The current single-reference-only SAVE restriction must be removed.

Unset reference and empty token value are different concepts. Clearing `references.value` preserves the semantic token's stored `TokenValue`; the current generator falls back to that literal value. A newly created semantic single token starts with an empty string, but deletion-driven clearing of an existing reference does not silently overwrite the semantic token's stored value.

If a reference ID is present, validation still requires:

- the target exists in the proposed final state;
- the target belongs to the same project;
- the target is primitive;
- target category/type compatibility is valid for the slot;
- self-reference is not allowed.

### Delete token

Delete is a detail-panel action with explicit confirmation.

For a token without incoming references:

1. Confirm deletion.
2. Remove the token from `draftModel`.
3. Show a DELETE operation in staged review.
4. On discard, restore the base row.

For a token with incoming references:

1. Compute every incoming edge from the current draft graph.
2. Show a confirmation dialog listing affected semantic token names and slots.
3. Explain that those references will become `unset`.
4. On confirm, stage:
   - the target token DELETE;
   - one reference-clear UPDATE for each affected source token and slot.
5. Store those operations as one client-side impact group.
6. Keep the database unchanged until publish.

Cancelling the dialog must not mutate `draftModel`.

Incoming references normally exist only for primitive targets because current reference compatibility requires primitive targets. The grouping logic must still operate from graph data rather than hard-coding that primitive assumption.

## Impact Group Policy

An impact group represents one user action that produces multiple staged changes.

```ts
type StagedImpactGroup = {
  id: string;
  kind: "delete";
  sourceTokenId: string;
  affectedTokenIds: string[];
};
```

Impact groups are client-side draft metadata. They do not need to be sent as an API field unless later authorization or server-generated grouping requires it.

For primitive deletion:

- The deleted primitive is the source.
- Affected tokens are semantic reference sources whose slot becomes `null`.
- Discarding the group restores the deleted token and every generated reference clear.
- A generated reference-clear operation cannot be discarded independently while its group is active.
- A manual edit made to an affected semantic token after confirmation remains part of that row's staged update. Group discard must restore only generated reference changes and must not erase unrelated later edits.

The final request sends ordinary token changes. The server validates the final proposed graph, not the client impact-group metadata.

## Staged Operation Contract

Replace the update-only staged token shape with a discriminated union.

```ts
type CreateStagedTokenChange = {
  operation: "create";
  tokenId: string;
  tokenTypeId: string;
  name: string;
  value: TokenValue;
  references: ReferenceChange[];
};

type UpdateStagedTokenChange = {
  operation: "update";
  tokenId: string;
  name?: {
    before: string;
    after: string;
  };
  value?: {
    before: TokenValue;
    after: TokenValue;
  };
  references: ReferenceChange[];
};

type DeleteStagedTokenChange = {
  operation: "delete";
  tokenId: string;
  name: string;
  value: TokenValue;
  references: ReferenceChange[];
};

type StagedTokenChange =
  CreateStagedTokenChange | UpdateStagedTokenChange | DeleteStagedTokenChange;
```

Do not use a single optional update object for all three operations.

### Create semantics

- `tokenId` is generated by the client and validated as a UUID.
- `tokenTypeId` selects the token's immutable type.
- `references` contains only assigned slots.
- Each create reference uses `beforeTokenId: null`.
- A created token may reference another token created in the same batch.
- Create token IDs must not collide with existing token IDs.

### Update semantics

Keep existing optimistic-concurrency values:

- `name.before`
- `value.before`
- `references[].beforeTokenId`

An unchanged operation must not be submitted. A parsed operation with no effective name, value, or reference change is a no-op and contributes to empty-batch rejection.

### Delete semantics

The delete operation is an optimistic delete:

- `name` is the expected current name.
- `value` is the expected current value.
- `references` are the expected current outgoing references, with `afterTokenId: null`.

These fields protect against concurrent edits. The server must not delete by ID alone without checking the submitted expected state.

### Reference change semantics

Existing `ReferenceChange` remains:

```ts
type ReferenceChange = {
  slot: TokenReferenceSlot;
  beforeTokenId: string | null;
  afterTokenId: string | null;
};
```

For grouped primitive deletion:

```ts
{
  slot: "value",
  beforeTokenId: "deleted-primitive-id",
  afterTokenId: null
}
```

## Domain Validation

### Proposed-state algorithm

Validation must operate on a complete proposed final state:

1. Index current tokens and references.
2. Validate operation uniqueness and optimistic expectations.
3. Apply deletes to token identity sets.
4. Apply creates to the token index.
5. Apply updates to names and values.
6. Apply reference clears and assignments.
7. Remove outgoing references of deleted tokens.
8. Validate the complete remaining token/reference graph.

The final-state approach is required because a create may be referenced in the same request and a delete may require reference clears from other tokens in that request.

### Create validation

- UUID format and batch uniqueness.
- Token ID does not already exist.
- Token type exists and belongs to the project.
- Token name format is valid.
- Generated CSS variable is unique in the final state.
- Value satisfies the token type's expected kind.
- Primitive `var()` restrictions are enforced.
- Initial references are valid against the final graph.

### Update validation

Keep current:

- missing-token and project checks;
- expected name/value/reference conflict checks;
- type-specific value validation;
- generated CSS variable collision validation;
- slot compatibility and reference target validation.

### Delete validation

- Token still exists.
- Token belongs to the project.
- `name` matches current state.
- `value` matches current state.
- Submitted outgoing references match current references.
- No outgoing reference is omitted.
- No remaining token references the deleted token.
- A source token may retain another reference if the deleted target was in a different slot.

If a client omits one required incoming reference clear, validation fails. The server must never silently infer or apply the clear.

### No-op rules

Publishing requires at least one persisted change. The following are no-ops:

- create followed by delete of the same client-only ID in one request;
- update before equals after for all fields;
- reference clear for a nonexistent reference;
- delete and recreate of the same ID with identical state.

The parser may accept syntactically valid no-ops, but domain validation/publication must reject a batch whose final database state is unchanged.

## Database Work

### Token repository

Add:

```ts
deleteToken(
  database,
  projectId,
  tokenId
): Promise<boolean>
```

The query scopes by both `project_id` and `id`.

### Reference repository

Reuse scoped `deleteTokenReference` and `setTokenReference`. No cascade migration is required.

Delete mutation order inside the transaction:

1. Clear incoming references through normal reference UPDATE operations.
2. Remove outgoing references of deleted tokens.
3. Delete token rows.
4. Insert created tokens.
5. Update existing tokens.
6. Set created/updated references.

The order may be adjusted to satisfy foreign-key constraints, but all operations must observe the fully validated final state.

## Service Behavior

`saveStagedChanges` must:

1. Load current token types, tokens, and references.
2. Validate and build the proposed final state.
3. Apply operation-specific mutations.
4. Reload persisted tokens and references.
5. Identify effective changed token IDs for audit metadata.
6. Return created/updated tokens and deleted IDs.

Suggested result extension:

```ts
type SaveStagedChangesResult = {
  tokens: Token[];
  deletedTokenIds: string[];
  references: TokenReference[];
};
```

`changedTokenIds` includes created, updated, reference-cleared, and deleted IDs. Deleted tokens are not included in `tokens`.

`publishStagedChanges` keeps its current transaction boundary, stable request replay, no-change check, release creation, snapshot, and publish behavior.

## Publish Response and Reconciliation

The publish response includes:

- `release`
- created and updated `tokens`
- `deletedTokenIds`
- current references for affected surviving tokens

The Workbench response validator must:

1. Verify project scope.
2. Match each returned token to a create or update operation.
3. Require created IDs that did not exist in the base model.
4. Preserve token type for update IDs.
5. Match deleted IDs exactly to delete operations.
6. Reject duplicates and missing response entities.
7. Verify returned references target existing final tokens.

Reconciliation must:

- insert created rows into `baseModel`;
- update rows in `baseModel`;
- remove deleted rows from `baseModel`;
- rebuild display/reference lookup state;
- preserve post-submit edits on unaffected fields;
- remove completed create/delete operations from `draftModel`;
- retain later local edits as new staged changes;
- remain safe after idempotent request replay.

## Workbench Model Work

### Changed-row replacement

The staged model must support:

```ts
type StagedChangeOperation = "create" | "update" | "delete";

type ChangedRow = {
  operation: StagedChangeOperation;
  rowId: string;
  category: string;
  kind: TokenKind;
  tokenType: string;
  tokenTypeId: string;
  before?: TokenValueViewModel;
  after?: TokenValueViewModel;
  change: StagedTokenChange;
  impactGroupId?: string;
};
```

`buildChangedRows` must compare in both directions:

- base-only row: DELETE;
- draft-only row: CREATE;
- both: UPDATE if effective differences exist.

The JSON staged view may aggregate these rows, but this model remains the source of publish operations and discard behavior.

### Draft actions

Expose:

```ts
addToken(tokenTypeId): string;
deleteToken(rowId): void;
updateRow(rowId, update): void;
discardImpactGroup(groupId): void;
```

`deleteToken` must use a transaction-like React state update:

- calculate impacted references from current draft;
- apply all reference clears;
- remove the deleted row;
- persist the impact group metadata;
- commit one model update.

Do not update the graph and reference clears in separate state writes.

### Single-reference SAVE

Remove the current `(draft.kind === "single-reference" && state.incomplete)` save block. A missing selected ID is invalid; an absent ID is valid.

Suggested distinction:

```ts
invalidReference = selectedId !== undefined && no valid option exists;
```

Unset and invalid reference must not share the same `missingReference` boolean.

## Local Persistence

Draft storage must persist enough information to restore deletion groups:

- base model;
- draft model;
- create/delete operation shape;
- impact groups.

If unchanged model diffing can reconstruct groups unambiguously, a separate persisted group list may be omitted. Any reconstruction must produce the same discard behavior after reload.

Pending-publish storage must parse the new discriminated operation contract and retain:

- request ID;
- request body;
- submitted base model;
- submitted draft model;
- impact groups needed for retry/reconciliation.

Contract-incompatible pending data must fail safely without automatic resend.

## Error Mapping

- Invalid create field: staged validation error with token ID and field.
- Existing create ID: validation conflict or duplicate-token issue.
- Missing/stale delete target: `staged-changes-conflict`.
- Expected delete name/value mismatch: `staged-changes-conflict`.
- Incoming reference omitted from final state: reference validation error.
- Invalid reference target: existing token-reference issue.
- Database FK race: transaction rollback; do not publish.
- Unknown network response: preserve draft and stable retry request.

No client error may claim a delete succeeded until the publish response has been reconciled.

## Implementation Steps

### Phase 1: Contract and parser

Files:

- `packages/contracts/operation.ts`
- `packages/contracts/validation/operations/staged-changes.ts`
- parser unit tests

Steps:

1. Add discriminated create/update/delete shapes.
2. Add parser paths for token type, create token fields, delete expected state, and reference changes.
3. Reject duplicate operation IDs and unknown fields.
4. Update publish request parsing and local-storage restore parsing.

Exit criteria:

- All three operations round-trip through the parser.
- Invalid combinations are rejected statically and at runtime.
- Existing update payload behavior is migrated deliberately.

### Phase 2: Final-state domain validation

Files:

- `packages/contracts/validation/operations/staged-changes-domain.ts`
- domain tests

Steps:

1. Apply create/update/delete to an in-memory proposed state.
2. Validate expected values for updates and deletes.
3. Validate final references and reference ownership.
4. Add created-token/type uniqueness and no-op checks.
5. Reject dangling references to deleted tokens.

Exit criteria:

- Same-batch create and reference assignment is valid.
- Delete plus required reference clears is valid.
- Delete without required clears is invalid.
- Unset references remain valid.

### Phase 3: Repository and service

Files:

- `packages/db/src/repositories/tokens.ts`
- `packages/application/src/services/staged-changes.ts`
- DB and application integration tests

Steps:

1. Add scoped token deletion.
2. Add operation-specific mutation handlers.
3. Return deleted IDs and surviving references.
4. Extend changed-token audit comparison to additions/removals.
5. Preserve the existing publish transaction.

Exit criteria:

- A mixed create/update/delete batch commits atomically.
- Any validation or DB failure rolls back the whole batch.
- Cross-project token IDs cannot be mutated.

### Phase 4: Workbench draft model

Files:

- `apps/workbench/features/tokens/state/staged-graph-model.ts`
- `apps/workbench/features/tokens/state/use-staged-actions.ts`
- `apps/workbench/features/tokens/state/staged-context.tsx`
- staged model tests

Steps:

1. Extend `ChangedRow`.
2. Detect CREATE and DELETE.
3. Add `addToken`.
4. Add single-state-transition `deleteToken`.
5. Add impact group discard.
6. Persist draft impact groups.

Exit criteria:

- Add and delete produce expected operation payloads.
- Reloading a draft preserves impact-group discard.
- Unrelated post-delete edits survive generated-group discard.

### Phase 5: Editor integration

Files:

- token type node and graph wiring;
- `apps/workbench/features/tokens/components/token-value/token-value-detail.tsx`;
- `apps/workbench/features/tokens/state/use-token-value-editor.ts`;
- `apps/workbench/features/tokens/model/token-value-editor.ts`.

Steps:

1. Enable add-child-token.
2. Select a newly created row automatically.
3. Add delete action and impact confirmation dialog.
4. Allow unset semantic single references.
5. Prevent SAVE only for a selected invalid/unavailable reference.

Exit criteria:

- Primitive and semantic tokens can be created.
- Delete cancel has no draft side effects.
- Delete confirm stages target deletion and all affected reference clears.
- Unset single reference can be saved and published.

### Phase 6: Publish reconciliation

Files:

- `apps/workbench/features/tokens/state/staged-save-result.ts`
- staged save and pending-publish tests

Steps:

1. Validate `deletedTokenIds`.
2. Insert/remove rows during reconciliation.
3. Rebuild generated display state.
4. Preserve later edits.
5. Test create/delete retry idempotency.

Exit criteria:

- No phantom deleted rows remain.
- Newly created rows appear in both base and draft with submitted persisted values.
- Stable request retry does not duplicate tokens or errors.

## Required Test Matrix

1. Create primitive token.
2. Create semantic token with unset references.
3. Create two tokens with a same-batch reference.
4. Rename primitive referenced by semantic tokens.
5. Delete unreferenced primitive.
6. Delete referenced primitive, cancel, and verify no mutation.
7. Delete referenced primitive, confirm, and clear modes/typography/single slots.
8. Discard delete impact group and restore all generated clears.
9. Delete source plus affected semantic token in the same batch.
10. Omit one required clear and reject server-side.
11. Mixed create/update/delete publish with one release.
12. Transaction rollback after a later mutation fails.
13. Unknown publish outcome and stable retry.
14. Unset single-reference save and publish.

## Verification Commands

```bash
npm run test --workspace @repo/db
npm run test --workspace @repo/application
npm run test --workspace workbench
npm run check-types
npm run lint --workspace workbench
```

Run contract tests through the repository test configuration selected for `packages/contracts`; that workspace currently has type-check scripts but no dedicated `test` script.

## Acceptance Criteria

- Create and delete never write before publish.
- Create/update/delete use a discriminated contract.
- Primitive deletion explicitly clears all required incoming references in one impact group.
- Database cascade is not used.
- Unset semantic references save and publish.
- Invalid or unavailable selected references still fail validation.
- Mixed token mutations publish atomically with one release.
- Stable retries remain idempotent after any unknown outcome.
- Workbench reconciliation matches the persisted final graph.
