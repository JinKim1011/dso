# Local-first editor pivot

This document defines the planned pivot from DSO's server-based Workbench to a browser-only, local-first design-token editor.

The exported JSON is the machine-readable source of design-system meaning, not only a backup or persistence format. Agents use it to understand hierarchy, intent, relationships, and the context for choosing tokens. Exported CSS is the practical runtime representation of that same token graph. JSON and CSS must describe a consistent design system rather than diverging into separate sources.

## 1. Product scope

The MVP is a single-user design-token editor that runs entirely in the browser.

Users can:

- Open the editor without login or account creation
- Start a design-token document
- Edit token types and tokens
- Edit intent descriptions
- Edit direct reference slots
- Persist the current document locally
- Export the complete source document as JSON
- Export generated CSS

The MVP does not include:

- User accounts or sessions
- Project roles or permissions
- PostgreSQL or database migrations
- HTTP APIs
- API keys
- Release publishing or signing
- Trust verification
- The CLI
- JSON import
- Components or document templates

The single active-document model is the initial persistence scope. Multiple named local documents, import reconciliation, and cloud synchronization are outside the MVP.

## 2. Browser source JSON schema

The browser source JSON is the portable, agent-readable source of design-tokens meaning. It contains the complete editable design-token document and is intended for consumers that need to reason about token usage, not only read final CSS values.

Its primary audiences are developers implementing components and layouts, AI agents selecting tokens for the right context, tooling that validates or renders design-system artifacts, and the local editor as a durable backup.

Hierarchy, direct references, and descriptions have distinct roles:

- Hierarchy identifies the token category and narrows likely usage through token-type depth
- Direct references preserve relationships between primitive and semantic tokens
- Descriptions explain usage intent that hierarchy alone cannot reliably infer
- CSS variable names connect machine-readable meaning to runtime custom properties

The source schema includes:

- `schemaVersion`: format version
- `name`: user-facing document name
- Token types and hierarchy
- Primitive and semantic tokens
- Direct reference slots
- Mode and typography slots
- Optional token-type descriptions
- Optional token descriptions
- Deterministic UUID-like IDs
- Ordering metadata
- CSS variable names

Components and document templates are deprecated and are not included.

Server, release, account, role, API-key, signing, and staged-publishing fields are excluded.

### Hierarchy

Hierarchy follows the existing token graph model:

- A token type has an optional `parentTypeId`
- A root token type has `parentTypeId: null`
- Parent and child token types remain in the same category
- Token types and tokens have deterministic IDs
- The human-readable hierarchy is derived from category, token-type name, and token name
- Array position or an explicit `order` field preserves ordering

Hierarchical names are presentation metadata, not stable relationships. Renaming a token or token type must not break references.

### Intent

`TokenType` and `Token` records may include an optional `description`.

Descriptions are omitted when empty. They provide detailed intent that hierarchy alone cannot infer.

The hierarchy itself remains agent-readable context:

```text
category -> token type hierarchy -> token
```

Intent belongs in the source JSON because it is context for agent decisions. CSS cannot preserve token descriptions or hierarchy as part of runtime declarations.

### Agent context

The root of the source JSON contains an editable `agentContext` field:

```json
{
  "agentContext": {
    "purpose": "Define the meaning and usage of this design system.",
    "usage": "Choose the most specific token that matches the component intent.",
    "constraints": "Prefer semantic tokens over primitive tokens. Preserve mode and reference relationships."
  }
}
```

`agentContext` is:

- Stored in the browser-local document
- Included in exported JSON
- Editable in export setup
- Agent-facing context rather than CSS or UI state
- Separate from token-level descriptions and hierarchy

The `purpose`, `usage`, and `constraints` fields help agents understand how to consume the exported design-system document. They do not replace hierarchy or token descriptions.

CSS does not contain `agentContext`. A separate agent guide may become a generated or documentation-level artifact later, but it is not required for the first MVP.

### CSS variables

CSS variable names remain in source JSON:

- Primitive tokens store their CSS variable name
- Semantic tokens store their CSS variable name
- Typography tokens normally keep `cssVar: null`

CSS variable names are read-only in the Workbench UI. They are preserved in export and validated or derived by the generator.

### IDs

IDs are deterministic UUID-like values:

- Token and token-type IDs remain stable across edits and exports
- IDs are the relationship keys used by references
- Creating a token or token type assigns a new ID
- Renaming or changing CSS variables does not change IDs
- Canonical export must not replace existing IDs

### References

References remain direct relationships rather than resolved CSS values:

- A single semantic reference uses the `value` slot
- Mode semantics use `light` and `dark`
- Typography semantics use `fontSize`, `fontWeight`, and `lineHeight`
- Primitive tokens do not contain references
- Semantic references resolve only to primitive tokens

### Draft JSON shape

```json
{
  "schemaVersion": 1,
  "name": "Acme Design System",
  "tokenTypes": [
    {
      "id": "2f0e7c8e-...",
      "parentTypeId": null,
      "category": "color",
      "name": "Primitive",
      "kind": "primitive",
      "description": "Foundation colors with no semantic meaning.",
      "order": 0
    }
  ],
  "tokens": [
    {
      "id": "4e3c...",
      "tokenTypeId": "2f0e7c8e-...",
      "name": "neutral-100",
      "cssVar": "--base-neutral-100",
      "description": "A neutral surface used for low-emphasis backgrounds.",
      "order": 0,
      "value": {
        "kind": "single",
        "value": "oklch(92.2% 0 0)"
      },
      "references": {}
    }
  ]
}
```

The shape is provisional until implementation and tests define the final validation contract.

### UI-only state

UI-only state is not part of the source JSON.

Examples include the selected token or type, expanded graph nodes, graph zoom and pan, sidebar size, filters, and current view.

UI-only state may be stored separately in browser storage when needed. It is not design-system meaning and must not affect canonical export.

## 3. IndexedDB persistence

The working document is persisted locally in IndexedDB.

Persistence requirements:

- The document survives page reloads
- Edits are saved durably
- The browser can recover the active document after a browser restart
- Persistence does not require network access or environment secrets
- UI-only state is optional and must not affect source JSON

The persistence adapter is a browser concern. Pure token contracts, validation, hierarchy logic, reference resolution, and generator logic remain reusable.

Storage failure behavior and multi-document behavior are not decided as part of the MVP initial scope.

## 4. Source JSON and CSS artifacts

The portable JSON and generated CSS have separate but matched responsibilities:

- `*.json` is the hierarchical, agent-readable source of meaning
- `*.css` is the practical runtime representation of the same token graph

The source JSON preserves direct relationships and intent. It does not contain resolved CSS aliases or release metadata.

The CSS artifact resolves direct references and renders browser-ready CSS. It must use names and relationships that correspond to the exported JSON. It is not imported back into the editor.

Consumer agents should use both artifacts together:

1. Read JSON to understand hierarchy and token intent.
2. Choose a token based on category, hierarchy, description, and references.
3. Use the matching CSS custom property or typography class at implementation level.
4. Use the JSON relationship graph to explain why a selected token is appropriate.

CSS export is therefore not an independent redesign of the design system. It is a deterministic rendering of the source JSON.

### Export operation

Export is one user action that downloads both artifacts:

- The JSON filename uses the document name plus a timestamp suffix
- The CSS filename uses the document name plus a timestamp suffix
- Both downloads are initiated by the same export action

Before export, the user can review export setup:

- Document name
- Filename and timestamp suffix
- Agent context fields
- The resolved/unresolved export state

Agent context is prefilled with practical defaults when a document is created or selected. The user may edit it before export.

Separate export buttons, ZIP packaging, and folder-picker support are outside the MVP.

Browser filenames include the two following extensions:

```text
<document-name>-<timestamp>.json
<document-name>-<timestamp>.css
```

Timestamp formatting and filename sanitization are implementation details to verify before implementation.

### Canonical JSON

Exported JSON is pretty-printed for human readability:

- Stable key order
- Stable array order
- Indentation and trailing newline
- UTF-8 encoding

Pretty-printed JSON uses indentation and line breaks. Compact JSON omits that formatting.

The canonical format does not include UI-only state or release metadata.

Re-exporting the same local document without edits produces the same canonical JSON bytes.

### Source export completeness

Source JSON export preserves the complete document structure:

- Empty categories remain
- Empty token types remain
- Unresolved mode, single, or typography slots remain

Source export must not remove unassigned information merely because it cannot affect CSS.

### CSS export behavior

CSS export rejects the document when semantic slots are unresolved.

Unresolved source fields remain in source JSON but are not silently omitted from CSS.

Generated CSS uses primitive CSS custom-property aliases:

- Semantic references render as `var(--primitive-css-var)`
- Primitive tokens keep their validated primitive CSS values
- Primitive values must not contain CSS `var()` functions
- Existing primitive and reference-domain validation remains in effect

The CSS artifact also includes Tailwind-compatible theme output:

- Existing `:root`, dark-mode, and typography CSS blocks remain
- `@theme inline` mappings expose resolved custom properties for Tailwind utility generation
- Mapping names are derived from valid exported CSS variable names
- Conflicting or invalid utility mappings are rejected rather than overwritten

CSS export does not mutate source JSON.

JSON and CSS are matched export artifacts:

- Every generated CSS custom property corresponds to an exported token
- Every CSS alias corresponds to an existing direct reference in JSON
- Typography classes correspond to exported typography tokens
- Mode declarations correspond to exported light/dark references
- Generated CSS does not introduce tokens absent from JSON
- Source JSON preserves the relationships represented by CSS

### Generator API boundary

The pure generator package remains the reusable owner of:

- Token graph validation
- Reference resolution
- Deterministic JSON/CSS rendering
- CSS and reference safety checks

The browser app adds a source-document adapter that converts browser JSON state into the generator's internal model.

Browser generation must not accept project, release, signing, or server snapshot types.

## 5. Export page

The local-first MVP adds a dedicated `/export` route. `/export` owns export setup and preview for the active browser document.

The export page shows:

- The generated JSON structure
- The generated CSS
- Token and reference resolution state
- Any unresolved semantic slots that block CSS export

The `/staged` route and its release-oriented staged model are removed rather than repurposed. Local token edits are the source of truth immediately, and export is the only delivery-like action.

Staged bulk apply, staged single apply, staged discard, pending publication recovery, and release request IDs are not carried into `/export`.

Undo behavior is not included in the export page:

- `/export` is not a commit or approval workflow
- No base/draft split is required
- Undo is a normal editor concern, not a staged artifact
- Export preview has no apply or discard operation

## 6. Import behavior

JSON import is outside the MVP.

The MVP provides export only:

- Downloaded JSON is a source backup
- Downloaded CSS is a generated artifact
- Exported JSON is not reopened through an import flow
- Starter templates are not created by importing JSON

Import reconciliation, validation, migration, duplicate IDs, and conflict policies are deferred until the browser editor has an implementation-ready local-document model.

## 7. Starter templates

Starter templates are a planned browser-local feature.

Templates are source-JSON documents in the same format as future exports. They are shipped as static JSON files and are copied into the new local document rather than reused as mutable global state.

This section is intentionally unresolved until template count, token taxonomy, and template editing behavior are decided.

## 8. Static deployment

The MVP is shipped as a static site with no environment secrets.

The implementation must remove:

- Server layouts that load database or session state
- Authentication routes
- Release and API-key routes
- Database and migration dependencies
- Signing configuration
- CLI integration
- Server-side rate limiting and release trust configuration

The static app may use Next.js static export or an equivalent browser-hosted framework, but the browser application must have no server runtime dependency.

## 9. Server implementation removal

The server implementation is archived on a separate branch before removal from the pivot branch.

The archived server implementation may include history for:

- PostgreSQL and migrations
- Authentication and sessions
- Project roles
- API keys
- Release APIs
- Signing and trust
- The CLI

The following code should remain in or be adapted for the local-first implementation:

- Token contracts and validation
- Token reference resolution
- Generator rendering
- Canonical export logic
- Shared UI

The first implementation pass should remove server-dependent code without weakening pure generator and validation coverage.

## Implementation phases

The pivot should proceed through reversible phases. The server implementation is not removed until the browser editor has a verified source-document model, persistence, editing, preview, and export.

### Phase 0: Archive the server baseline

Create a named archive branch containing the current server implementation before pivot work removes or replaces server code.

The branch must remain available for:

- Historical reference
- Reusable application and database behavior
- Security and release-protocol evidence
- Recovery if the browser-only implementation changes scope

No pivot implementation is started from an uncommitted or unverified server baseline.

Exit criteria:

- The server baseline is committed and protected on the archive branch
- The pivot branch is created from a known commit
- The Workbench, generator, contracts, and tests have a recorded baseline

### Phase 1: Protect the pure core

Separate browser-facing work from server-only dependencies without changing product behavior.

Establish or preserve:

- Token contracts and validation
- Token hierarchy validation
- Token reference compatibility
- Primitive value validation
- Reference resolution
- Deterministic JSON/CSS rendering
- Shared UI components

Add source-document types and parser/adapter boundaries that do not depend on projects, releases, users, or sessions.

Exit criteria:

- Pure generator and contract tests pass
- The browser source model can be converted into the generator's internal model
- Server snapshot and release types are absent from browser-facing APIs

### Phase 2: Introduce browser source state

Create a browser source-document state that owns the complete active design-system document.

It includes:

- Document name
- Schema version
- Agent context
- Token types and hierarchy
- Tokens and direct references
- Ordering metadata
- CSS variable names
- Intent descriptions

Replace project and database loading only at the entry point of the browser editor. Preserve existing token editors and models where practical.

Exit criteria:

- The Workbench can render a source document without a database
- Editing token values updates the browser source state
- Agent context and descriptions are editable
- Pure validation and reference resolution operate on browser source state

### Phase 3: Add IndexedDB persistence

Persist the active browser source document in IndexedDB.

The persistence adapter should:

- Load the active document after page reload
- Save edits durably
- Recover the active document after browser restart
- Keep UI-only state separate from source JSON
- Fail visibly without reporting successful persistence

Avoid migrating server staged-draft storage until the browser source model is stable.

Exit criteria:

- A page reload restores the active document
- A browser restart restores the active document
- Editing and persistence can be tested independently
- Source JSON export is independent of IndexedDB storage

### Phase 4: Replace server routes and shell state

Remove login, project selection, account, role, API-key, and settings surfaces incrementally.

Recommended order:

1. Replace root and project routes with a browser-local document route
2. Remove authentication guards and session providers
3. Replace project context with document context
4. Remove project and settings navigation
5. Remove API route calls
6. Remove database imports from the Workbench

Keep the shared token editor and UI package available throughout this phase.

Exit criteria:

- Opening the app does not require database or authentication configuration
- There are no server calls on the normal editing path
- The app can build with server packages excluded
- No project or role concepts remain in the browser editor

### Phase 5: Add export page and remove staged publishing

Add a dedicated `/export` page for export setup and read-only preview.

The export page should show:

- Canonical source JSON
- Generated CSS
- Token and reference resolution state
- Agent context
- Unresolved semantic slots

Remove release-oriented staged actions:

- Bulk apply
- Single-row apply
- Staged discard
- Pending publish recovery
- Release request IDs
- Publish validation tied to staged database changes

Remove `/staged` from the browser shell and route structure. Do not route `/staged` to `/export`, because they represent different resources and workflows.

Add export setup:

- Document name
- Timestamped filenames
- Editable agent context
- Export status

Exit criteria:

- Preview has no publish, apply, or discard controls
- Source JSON and CSS are generated from the same browser document
- CSS export rejects unresolved semantic references
- Both exports use document-name and timestamp filename suffixes

### Phase 6: Add starter templates

Add starter templates only after the browser source-document schema is stable.

Templates are static JSON files in the source format. Selecting a template creates a new browser-local document rather than modifying a shared template.

Template scope is decided separately and is not a dependency for the core editor.

Exit criteria:

- Templates are valid source JSON
- Selecting a template creates a new persisted document
- Template and exported JSON use the same format

### Phase 7: Static build and server removal

Convert the Workbench to a static build and remove server-only packages only after browser behavior is covered by tests.

Remove or archive:

- Database package usage
- Authentication and session code
- API routes
- Release signing
- API-key management
- Server rate limiting
- CLI workspace
- Server-only environment configuration

Keep or adapt pure contracts and generator coverage.

Exit criteria:

- The static build runs with no environment secrets
- Normal edit, persistence, preview, and export work offline
- No server endpoints are required
- The archived branch preserves current server history
- Package scripts and documentation no longer require PostgreSQL

### Phase 8: Documentation and final cleanup

Update product documentation after implementation behavior is verified.

This includes:

- README
- Workbench setup
- Pivot scope
- Root product purpose
- Deployment instructions
- Threat model state
- Package and repository structure

Exit criteria:

- Documentation describes implemented browser-only behavior
- Server setup is presented only through the archive branch
- No implemented section is described as planned
- Verification commands cover browser persistence and export
