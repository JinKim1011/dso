# Local-first editor pivot

This document tracks the pivot from DSO's server-backed Workbench to a browser-only, local-first design-token editor.

The browser source document is the canonical editable design-system artifact held locally. Exported JSON is the machine-readable consumer document, while generated CSS is the runtime representation of the same token graph.

## Product scope

The local-first MVP is a single-user editor that runs entirely in the browser.

Implemented or planned product behavior:

- Open the editor without login or account creation
- Create and edit token types, tokens, descriptions, and direct references
- Persist the active source document in IndexedDB
- Export canonical machine-readable JSON
- Export generated CSS
- Use local React state and static browser routes

The MVP does not include:

- Accounts or sessions
- Project roles or permissions
- PostgreSQL or database migrations
- HTTP APIs
- API keys
- Release publishing or signing
- Trust verification
- The CLI
- JSON import
- Components or document templates
- Multiple named local documents
- Cloud synchronization

## Browser source model

The source model belongs in [document/types.ts](../../apps/workbench/domain/document/types.ts).

It contains:

- `schemaVersion`
- Document name
- Agent context
- Token types and hierarchy
- Primitive and semantic tokens
- Direct reference slots
- Mode and typography slots
- Optional token and token-type descriptions
- Deterministic IDs
- Token ordering
- CSS variable names

The source model excludes server, project, release, account, role, API-key, signing, staged-publishing, UI-only, component, and template fields.

The hierarchy, direct references, descriptions, and CSS variable names have separate roles:

- Hierarchy defines category and token-type relationships.
- References preserve direct primitive-to-semantic relationships.
- Descriptions explain intent that hierarchy alone cannot express.
- CSS variable names connect source meaning to runtime custom properties.
- UI-only state stays outside source JSON.

## Browser architecture

The browser editor uses a single active `Document` as source state.

```text
App layout
  -> EditorProvider
    -> IndexedDB
    -> /editor content
    -> /export content
```

Relevant implementation areas:

- [editor-context.tsx](../../apps/workbench/features/editor/context/editor-context.tsx) owns active document and persistence status.
- [document.ts](../../apps/workbench/features/editor/model/document.ts) owns immutable source-document mutations.
- [indexeddb-storage.ts](../../apps/workbench/features/editor/adapters/indexeddb-storage.ts) owns browser persistence.
- [document-json.ts](../../apps/workbench/features/editor/adapters/document-json.ts) owns source JSON parsing and serialization.
- [document-to-graph.ts](../../apps/workbench/features/editor/adapters/document-to-graph.ts) converts source documents into token graph view models.
- [token-graph-editor.tsx](../../apps/workbench/features/tokens/views/token-graph-editor.tsx) owns React Flow presentation and editing callbacks.
- [editor-view.tsx](../../apps/workbench/features/editor/views/editor-view.tsx) composes the editor workspace.
- [export-view.tsx](../../apps/workbench/features/export/views/export-view.tsx) owns the export route view.

The browser app must not require server snapshots, project roles, releases, users, sessions, API routes, or database repositories.

## Agent context

The root source document contains an editable `agentContext` object:

```json
{
  "agentContext": {
    "purpose": "Define the meaning and usage of this design system.",
    "usage": "Choose the most specific token that matches the component intent.",
    "constraints": "Prefer semantic tokens over primitive tokens. Preserve mode and reference relationships."
  }
}
```

Agent context is:

- Stored in the active browser document
- Included in exported generated JSON
- Editable before export
- Separate from CSS and UI-only state

## Export

The browser editor has a dedicated `/export` route.

Generated JSON and generated CSS have separate responsibilities:

- Generated JSON preserves consumer-visible hierarchy, intent, resolved values, ordering, and agent context.
- CSS resolves references and renders browser-ready custom properties.

The browser's internal source document is not exported in the first phase. It remains an IndexedDB-only editing state.

The export route should show:

- Canonical generated JSON
- Generated CSS
- Resolved and unresolved reference state
- Agent context
- Export setup and status

Export filenames use the document name and timestamp.

CSS export must reject unresolved semantic references. Primitive values must remain primitive CSS values and must not contain `var()` functions.

The generator remains the owner of:

- Graph validation
- Reference resolution
- Deterministic JSON/CSS rendering
- CSS and reference safety checks

Browser export must not accept project, release, signing, or server snapshot types.

## Current implementation status

The browser foundation is implemented on the `feat/browser-only-foundation` branch.

- **Phase 0: Complete.** The server baseline is archived on `archive/server-baseline`, and pivot work is on `pivot/local-first-editor` and `feat/browser-only-foundation`.
- **Phase 1: Complete for the browser foundation.** Browser source types, parsing, mutations, graph mapping, reference resolution, and generated JSON/CSS logic exist. They are still coupled to Workbench-local export modules until server package removal is completed.
- **Phase 2: Implemented.** `/` renders a browser editor backed by `EditorProvider`, and token and reference mutations update browser source state. Agent context editing is available on `/export`. Token descriptions are editable in the shared token detail forms. Token-type description editing remains separate and not implemented.
- **Phase 3: Implemented.** IndexedDB loads, saves, clears, and reports persistence failures. Reload and persistence behavior are covered by tests.
- **Phase 4: Implemented.** Login, projects, authentication, database-backed shells, API routes, server packages, staged publishing, CLI, migrations, and server-only Workbench dependencies have been removed. `/` and `/export` are the remaining product routes.
- **Phase 5: Implemented for core export.** `/export` supports generated JSON/CSS previews, agent-context setup, document naming, and two-artifact download. Filename setup, resolved/unresolved status, and CSS block validation still need completion.
- **Phase 6: Not started.** Starter templates are not implemented.
- **Phase 7: Implemented for the Workbench.** Next is configured for static export, server routes are absent, and the production build generates only `/`, `/export`, and static assets.
- **Phase 8: Not started.** Final documentation and cleanup are pending.

## Implementation phases

### Phase 4: Remove server routes and shell state

Before removing server code:

1. Replace root and project routes with browser-local routes.
2. Remove authentication guards and session providers.
3. Replace project context with document context.
4. Remove project and settings navigation.
5. Remove API route calls.
6. Remove database imports from the normal Workbench path.

Exit criteria:

- Opening the app does not require authentication or database configuration.
- The normal editor path makes no server calls.
- No project or role concepts remain in the browser editor.

### Phase 5: Complete export

Implement the export setup and preview:

- Canonical generated JSON
- Generated CSS
- Reference resolution state
- Unresolved semantic slots
- Document name and timestamped filenames
- Editable agent context
- JSON/CSS download status

Remove `/staged` and all staged-publishing UI and request behavior from the browser route structure.

Exit criteria:

- Preview has no publish, apply, or discard controls.
- JSON and CSS come from the same active document.
- CSS export rejects unresolved semantic references.
- Both downloads use document-name and timestamp filename suffixes.

### Phase 6: Add starter templates

Add static source-JSON templates only after the source schema is stable.

Selecting a template creates a new persisted document. It must not mutate or share template state.

### Phase 7: Static build and server removal

Convert the Workbench to a static build and remove server-only packages only after browser behavior is tested.

Remove or archive:

- Database usage
- Authentication and session code
- API routes
- Release signing
- API-key management
- Server rate limiting
- CLI workspace
- Server-only environment configuration

Exit criteria:

- The static build has no environment secrets.
- Editor, persistence, preview, and export work offline.
- Normal browser behavior requires no server endpoint.
- Server history remains on the archive branch.

### Phase 8: Final documentation and cleanup

Update product documentation after browser-only behavior is verified.

This includes:

- README
- Workbench setup
- Pivot scope
- Root product purpose
- Deployment instructions
- Threat model state
- Repository structure

## Server archive

The server implementation is preserved on the `archive/server-baseline` branch.

It remains available for historical reference and for reusable validation, generator, and security evidence.
