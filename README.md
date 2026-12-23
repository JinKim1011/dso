# Design-system Semantic Origin (DSO)

DSO is a browser-only design-token editor. It preserves design-system meaning in a machine-readable JSON document and generates the CSS consumed by implementation projects.

The local-first flow is:

1. Start or open the active browser document.
2. Edit token types, tokens, intent, and references.
3. Persist the active document in IndexedDB.
4. Preview the generated consumer JSON and CSS.
5. Download the generated JSON and CSS artifacts.

## Implemented use cases

- Edit and persist an active design-token document in the browser.
- Create, update, and delete token types and tokens.
- Record token intent and direct primitive/semantic references.
- Preview and download deterministic generated JSON and CSS.
- Run the Workbench without login, PostgreSQL, API routes, signing, or environment secrets.

## Not yet implemented

- Token-type create and delete workflows
- Starter templates
- JSON import
- Multiple named local documents
- Component and document-template authoring

## Repository

```text
apps/
  workbench/     Browser-only Workbench
  docs/          Product and concept documentation

packages/
  contracts/     Domain contracts and validation
  eslint-config/ Shared ESLint configuration
  generator/      Pure token reference resolution and artifact rendering
  typescript-config/
                  Shared TypeScript configuration
  ui/            Shared UI
docs/            Architecture and pivot documentation
```

## Technology

- TypeScript, React, Next.js
- IndexedDB
- npm workspaces and Turborepo
- Vitest

## Local development

### Prerequisites

- Node.js 18+
- npm 10.9.4+

### Install

```bash
npm install
```

```bash
npm run dev
```

The Workbench runs at `http://localhost:3000`. The documentation app runs at `http://localhost:3001`.

## Commands

```bash
npm run build
npm run lint
npm run check-types
npm run format
```

Run package tests through the relevant workspace, for example:

```bash
npm --workspace @repo/generator test
npm --workspace workbench test
```

## Documentation

- [Local-first pivot](./docs/notes/pivot-local-first-editor.md)
- [Generator contract redesign](./docs/notes/generator-contract-redesign.md)

## Status

DSO is under active development. The browser editor, IndexedDB persistence, generated JSON/CSS export, and static Workbench build are in the local-first implementation phase.
