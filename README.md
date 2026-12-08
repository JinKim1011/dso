# Design-system Semantic Origin (DSO)

DSO is the signed source of design-system meaning: tokens, components, and their intent, published as verifiable releases and rendered as agent-first documentation.

The current release flow is:

1. Author and stage token changes in the Workbench.
2. Save and publish the changes as one atomic operation.
3. Store an immutable release snapshot.
4. Deliver a signed release through the HTTP API.
5. Verify and generate `tokens.json` and `tokens.css` with the CLI.

## Implemented use cases

- Authenticate Workbench users with database-backed sessions.
- Create projects and automatically grant the creator the `admin` role.
- Select projects from `/projects` and switch them from project-scoped token and settings routes.
- Stage, save, and publish authorized token changes atomically.
- Store and serve immutable, signed release snapshots.
- Download project-scoped releases with expiring, revocable API keys.
- Create and revoke project-scoped API keys in Workbench Settings.
- Re-verify cached releases offline and generate deterministic `tokens.json` and `tokens.css` with the CLI.

## Not yet implemented

- Public user sign-up
- Token-type create and delete workflows
- Component create and delete workflows
- Document-template create and delete workflows

## Repository

```text
apps/
  workbench/     Web application and API
  cli/           Signed-release client and token generator
  docs/          Product and concept documentation

packages/
  application/   Authentication, authorization, and application services
  contracts/     Domain contracts and validation
  db/            PostgreSQL repositories, migrations, and seed helpers
  eslint-config/ Shared ESLint configuration
  release-protocol/
                  Canonicalization, signing, parsing, and verification
  generator/      Pure token reference resolution and artifact rendering
  seed-data/     Development seed data
  typescript-config/
                  Shared TypeScript configuration
  ui/            Shared UI

database/
  migrations/    PostgreSQL schema migrations

docs/            Architecture, database, and security documentation
scripts/         Repository scripts
```

## Technology

- TypeScript, React, Next.js
- PostgreSQL and `pg`
- npm workspaces and Turborepo
- Vitest
- Argon2id for password hashing
- Ed25519 for published-release signatures

## Local development

### Prerequisites

- Node.js 18+
- npm 10.9.4+
- Docker

### Install

```bash
npm install
```

### Configure and run

The Workbench requires PostgreSQL, seeded data, and environment configuration. Follow [Workbench local development](./docs/database/workbench-local-development.md) for the complete setup.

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

Manage the database and release signing configuration:

```bash
npm run db:migrate
npm run db:seed
npm run signing:generate -- release-key-2026-11
npm run signing:verify
```

Run package tests through the relevant workspace, for example:

```bash
npm --workspace @repo/db test
npm --workspace @repo/application test
npm --workspace @repo/release-protocol test
npm --workspace @repo/generator test
npm --workspace @jin_kim/dso-cli test
npm --workspace workbench test
```

Consumer repositories can install the published CLI package and verify the executable:

```bash
npm install --save-dev @jin_kim/dso-cli
npx dso --version
```

Using `dso pull` also requires `DSO_API_URL`, a project-scoped `DSO_API_KEY`,
and an independent `DSO_RELEASE_TRUST_FILE` containing the production Ed25519
public signing key. See [CLI usage](./apps/cli/README.md) for pull, generate,
trust-file, and key-rotation setup.

Database integration tests require separate development and test databases. See [migration verification](./docs/database/migration-verification.md).

Production feature enablement is explicit. Set the following environment variables when each corresponding capability is ready:

```env
DSO_WORKBENCH_AUTH_ENABLED=true
DSO_PUBLISH_ENABLED=true
DSO_API_KEY_MANAGEMENT_ENABLED=true
```

Production signing also requires `DSO_RELEASE_SIGNING_KEY_ID`, `DSO_RELEASE_SIGNING_PRIVATE_KEY`, and `DSO_WORKBENCH_ORIGIN`. Local development enables authentication, publishing, and API-key management by default.

## Documentation

- [CLI usage](./apps/cli/README.md)
- [Workbench local development](./docs/database/workbench-local-development.md)
- [ER model](./docs/database/er-model.md)
- [Migration verification](./docs/database/migration-verification.md)
- [Published release API contract](./docs/database/published-release-api.md)
- [Threat model](./docs/security/threat-model.md)
- [Implemented security measures](./docs/security/implemented-security-measures.md)

## Status

DSO is under active development. The core Workbench, project creation and switching, publishing, API-key, and CLI flows are implemented. Production enablement and operational hardening remain in progress.
