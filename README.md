# Design-system Semantic Origin (DSO)

DSO is a browser-only design-token editor. It captures design-system meaning, exports a machine-readable JSON document, and generates matching CSS.

## Product scope

- Edit primitive and semantic tokens
- Edit token intent and references
- Persist the active document in IndexedDB
- Export generated JSON and CSS
- Run entirely in the browser without accounts or backend services

The MVP does not include server releases, authentication, teams, roles, API keys, a CLI, JSON import, or component/document-template authoring.

## Repository

```text
apps/
  workbench/ Browser-only Workbench

packages/
  eslint-config/ Shared ESLint configuration
  typescript-config/ Shared TypeScript configuration
  ui/ Shared UI components

docs/
  notes/ Product and implementation notes
```

## Development

```bash
npm install
npm run dev
npm run check-types
npm --workspace workbench test
npm run build --workspace workbench
```

The Workbench runs at `http://localhost:3000`.
