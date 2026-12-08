# Implemented security measures

This document inventories security controls implemented in application code and records their primary verification evidence. It does not claim that deployment, network, provider, or operational controls are complete.

Find relevant reads in:

- [threat model](./threat-model.md) for assets, trust boundaries, threats, and required failure behavior
- [published release API contract](../database/published-release-api.md) for the signed download contract
- [migration verification](../database/migration-verification.md) for database schema verification.

## Authentication and sessions

- Passwords are hashed and verified with Argon2id.
- Successful authentication uses an opaque database-backed session.
- Session cookies are `HttpOnly` and `SameSite=Lax`; the `Secure` attribute is enabled in production.
- Invalid, expired, and deleted sessions are rejected by application services.
- Invalid-login audit events are recorded without treating the attempted account as the authenticated actor.

Evidence:

- [`passwords.ts`](../../packages/application/src/services/passwords.ts)
- [`authentication.ts`](../../packages/application/src/services/authentication.ts)
- [`auth-session-cookie.ts`](../../apps/workbench/src/server/auth-session-cookie.ts)
- Authentication integration tests in `packages/application/test/`

## Authorization and project isolation

- Protected operations require an authenticated authorization context.
- Workbench release reads and writes verify project membership.
- Dynamic project routes verify membership before loading project data.
- Project creation requires authentication and creates the creator as `admin`.
- Publishing is restricted to publisher and administrator roles.
- API-key creation and revocation are restricted to administrators.
- API-key create/revoke have a browser settings UI for project administrators.
- Release downloads verify API-key project scope and the `release:read` scope.
- Session and API-key access to inaccessible releases is mapped to not-found behavior.

Evidence:

- [`authorization.ts`](../../packages/application/src/services/authorization.ts)
- [`download-release.ts`](../../packages/application/src/services/download-release.ts)
- [`published-releases.ts`](../../packages/application/src/services/published-releases.ts)
- [`project layout`](../../apps/workbench/app/projects/[projectId]/layout.tsx)
- [`project creation route`](../../apps/workbench/app/api/projects/route.ts)
- [`api-keys-view.tsx`](../../apps/workbench/features/settings/api-keys/views/api-keys-view.tsx)
- [`use-create-api-key.ts`](../../apps/workbench/features/settings/api-keys/hooks/use-create-api-key.ts)
- [`use-revoke-api-key.ts`](../../apps/workbench/features/settings/api-keys/hooks/use-revoke-api-key.ts)
- Workbench and application authorization tests

## Browser request security

- Cookie-based mutations enforce configured trusted-origin checks.
- Mutations require `X-DSO-CSRF: 1`.
- Present `Sec-Fetch-Site` metadata must be `same-origin`.
- Missing, invalid, or `null` origin configuration fails closed.
- Responses configure:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`
  - production HSTS
  - report-only Content Security Policy

  ## Rate limiting
  - Login attempts use a shared Upstash sliding-window limiter keyed by hashed IP and normalized email.
  - Publishing uses a project/user sliding-window limiter.
  - API-key creation and revocation use project/user sliding-window limiters.
  - Project creation uses a user sliding-window limiter.
  - Release downloads use project/key identifiers for API-key access and user/release identifiers for session access.
  - Rejected requests return `429` with `Retry-After`.
  - Redis or limiter timeout fails closed with a generic `503` and correlation ID.

  Evidence:

  - [`rate-limit.ts`](../../apps/workbench/src/server/rate-limit.ts)
  - [`login route`](../../apps/workbench/app/api/auth/login/route.ts)
  - [`publish route`](../../apps/workbench/app/api/releases/publish/route.ts)
  - [`API-key create route`](../../apps/workbench/app/api/api-keys/route.ts)
  - [`API-key revoke route`](../../apps/workbench/app/api/api-keys/[apiKeyId]/revoke/route.ts)
  - [`release download route`](../../apps/workbench/app/api/releases/[releaseId]/route.ts)
  - [`project create route`](../../apps/workbench/app/api/projects/route.ts)
  - Route and limiter unit tests

  The limiter implementation is verified in code and tests. Production Upstash availability, thresholds, and monitoring remain deployment evidence.

Evidence:

- [`csrf.ts`](../../apps/workbench/src/server/csrf.ts)
- [`next.config.js`](../../apps/workbench/next.config.js)
- [`security-headers.test.ts`](../../apps/workbench/test/security-headers.test.ts)

## Database and transaction security

- Database access uses parameterized repository queries.
- Schema constraints enforce project ownership, valid states, uniqueness, relationships, and audit scope.
- Token and reference writes use a project lock in a `READ COMMITTED` transaction.
- Staged changes, release creation, snapshot creation, publication, and audit writes roll back together on failure.
- Project creation, creator membership, default token types, and the project-created audit event roll back together on failure.
- Publish replay is protected by `publish_requests`; identical request IDs replay the stored result, and conflicting payload hashes are rejected.
- The submitter, project, request ID, payload hash, release ID, and response are stored atomically with publication.
- The CLI has no PostgreSQL dependency and receives release data only through the API.
- Database errors are mapped to generic API responses without exposing SQL, credentials, or stack traces.

Evidence:

- [`project-transaction.ts`](../../packages/application/src/services/project-transaction.ts)
- [`database/migrations/`](../../database/migrations)
- [`constraints.integration.test.ts`](../../packages/db/test/constraints.integration.test.ts)
- [`publishing.integration.test.ts`](../../packages/application/test/publishing.integration.test.ts)
- [`publish-requests.ts`](../../packages/application/src/services/publish-requests.ts)
- [`009_add_publish_idempotency.sql`](../../database/migrations/009_add_publish_idempotency.sql)

## API keys

- A combined `dso_<keyIdentifier>_<secret>` credential is returned only when a key is created.
- Only the secret hash is stored.
- Keys are project-scoped and support `release:read`.
- Active-key checks reject expired or revoked credentials.
- Wrong-project and wrong-scope access is rejected.
- API-key creation and revocation are available through the authenticated settings UI for project administrators.

Evidence:

- [`api-key-credentials.ts`](../../packages/application/src/security/api-key-credentials.ts)
- [`api-keys.ts`](../../packages/db/src/repositories/api-keys.ts)
- [`api-keys.integration.test.ts`](../../packages/application/test/api-keys.integration.test.ts)
- [`api-keys-view.tsx`](../../apps/workbench/features/settings/api-keys/views/api-keys-view.tsx)
- [`use-create-api-key.ts`](../../apps/workbench/features/settings/api-keys/hooks/use-create-api-key.ts)
- [`use-revoke-api-key.ts`](../../apps/workbench/features/settings/api-keys/hooks/use-revoke-api-key.ts)

## Published-release integrity

- The Workbench signs the canonical unsigned release response with Ed25519.
- The signing private key is loaded from `DSO_RELEASE_SIGNING_PRIVATE_KEY` and the public trust file contains the matching key ID.
- Production smoke testing verified `dso pull` and `dso generate` with the deployed signing pair.
- The envelope includes `algorithm`, `keyId`, and signature `value`.
- The CLI verifies the signature against an independently distributed local trust file.
- Unknown keys, modified payloads, malformed envelopes, and unsupported values are rejected.
- Responses are bounded and signature verification occurs before cache replacement or generation.
- CLI download rejects redirects, invalid UTF-8, malformed JSON, wrong content types, and oversized responses.
- Remote API URLs require HTTPS; plain HTTP is limited to loopback development.

Evidence:

- [`envelope.ts`](../../packages/release-protocol/src/envelope.ts)
- [`verify.ts`](../../packages/release-protocol/src/verify.ts)
- [`read-response.ts`](../../apps/cli/src/api/read-response.ts)
- [`release-client.ts`](../../apps/cli/src/api/release-client.ts)
- [`release-signing-config.ts`](../../apps/workbench/src/server/release-signing-config.ts)
- [`generate-release-signing-key.ts`](../../scripts/generate-release-signing-key.ts)
- [`verify-release-signing-environment.ts`](../../scripts/verify-release-signing-environment.ts)

## npm package distribution

- The consumer package is published as public `@jin_kim/dso-cli`.
- GitHub Actions publishes approved `cli-v<package-version>` tags through npm Trusted Publishing.
- npm provenance records the source repository, workflow, commit, and build origin.
- Verified release `@jin_kim/dso-cli@0.1.1` is available on npm and has provenance from GitHub Actions.
- Package publication rejects package names or versions that do not match the release script.
- Package publication reuses the CLI test, tarball validation, and installed-package smoke test.
- The published tarball contains only `package.json`, `README.md`, and `dist/cli.js`.
- The standalone executable bundles repository-owned runtime code and does not require monorepo `@repo/*` packages.
- The package is verified to exclude private signing-key markers and internal package imports.
- npm automation credentials are not stored in the repository or GitHub Actions workflow.

Evidence:

- [`package.json`](../../apps/cli/package.json)
- [`npm CLI release workflow`](../../.github/workflows/npm-cli-release.yml)
- [`CLI release tag verifier`](../../scripts/verify-cli-release-tag.mjs)
- [`tarball verifier`](../../apps/cli/scripts/check-package.mjs)
- [`installed-package smoke test`](../../apps/cli/scripts/smoke-installed-package.mjs)
- [`CLI package release plan`](../deployment/cli-package-release.md)

## CLI and local-file safety

- The CLI owns only `tokens.json` and `tokens.css` under the approved output root.
- Release data is not executed as shell input.
- Generated paths and output conflicts are validated before writing.
- Interactive replacement requires confirmation; non-interactive replacement requires `--force`.
- Unrelated files are preserved.
- `dso generate` re-verifies cache size, UTF-8/JSON, envelope schema, signing key, signature, and release ID before generation.
- Generated artifacts use staging and per-file atomic rename with backup restoration on command failure.

Evidence:

- [`pull.ts`](../../apps/cli/src/commands/pull.ts)
- [`release-cache.ts`](../../apps/cli/src/cache/release-cache.ts)
- [`read-release-cache.ts`](../../apps/cli/src/cache/read-release-cache.ts)
- [`generate.ts`](../../apps/cli/src/commands/generate.ts)
- [`atomic-artifacts.ts`](../../apps/cli/src/output/atomic-artifacts.ts)
- CLI pull, cache, generation, overwrite, and transaction tests in `apps/cli/test/`

## Audit events

Implemented audit actions:

| Action              | Actor   | Project  | Resource type | Resource ID              | Metadata   |
| ------------------- | ------- | -------- | ------------- | ------------------------ | ---------- |
| `login.succeeded`   | User    | None     | `account`     | None                     | None       |
| `login.failed`      | Unknown | None     | `account`     | Target user ID, if found | None       |
| `logout`            | User    | None     | `account`     | None                     | None       |
| `token.batch_saved` | User    | Required | `token_batch` | None                     | `tokenIds` |
| `release.published` | User    | Required | `release`     | Release ID               | None       |
| `api_key.created`   | User    | Required | `api_key`     | API key ID               | None       |
| `api_key.revoked`   | User    | Required | `api_key`     | API key ID               | None       |
| `project.created`   | User    | Required | `project`     | Project ID               | None       |

Successful domain actions and their audit records commit in the same transaction. Failed-login audit behavior follows its dedicated authentication transaction policy. `tokenIds` contains only unique IDs of actually changed tokens. Secrets and sensitive token content are excluded.

Evidence:

- [`007_add_constraints.sql`](../../database/migrations/007_add_constraints.sql)
- [`011_add_project_audit_scope.sql`](../../database/migrations/011_add_project_audit_scope.sql)
- Audit-event repository and application integration tests

## Not included as implemented

This inventory distinguishes implemented application code from deployment evidence. It does not claim that enforced CSP, Vercel Firewall, production rate-limit monitoring, backups, incident response, or Preview database isolation are complete until verified in deployment.
