# DSO CLI npm Package Release

This document defines the production goal, implementation work, and policy decisions for distributing the DSO CLI as an npm package.

Find relevant reads in:

- [CLI usage](../../apps/cli/README.md) for the current command, configuration, and cache contract.
- [Published release API contract](../database/published-release-api.md) for the authenticated signed-release endpoint consumed by `dso pull`.
- [W6 D1 deployment baseline](./w6-d1-deployment-baseline.md) for the Production domain and signing-key placement.
- [W6 D3 security evidence](./w6-d3-security-performance-evidence.md) for the implemented signed release and CLI verification flow.
- [Implemented security measures](../security/implemented-security-measures.md) for the repository's current release-verification controls.

## Goal

The goal is to let a consumer install one published DSO CLI package and use that package to retrieve and generate DSO design artifacts.

The intended production flow is:

```text
Consumer repository
  -> npm install @jin_kim/dso-cli
  -> dso pull --release <release-id>
  -> Workbench authenticated signed-release API
  -> verify signed envelope and cache release locally
  -> dso generate --release <release-id>
  -> verify cache again and write tokens.json and tokens.css
```

npm package publication and DSO release publication are separate operations:

- Publishing the npm package distributes CLI software.
- Publishing a DSO release distributes an immutable project snapshot through the Workbench.
- Installing a package does not download or verify a DSO release.
- The CLI still requires `DSO_API_URL`, `DSO_API_KEY`, and a trusted public key file for `dso pull`.
- `dso generate` remains offline and uses only the cached verified envelope and local trust file.

The package is not an implementation of the npm library that consumer applications import. Its public interface is the `dso` executable.

## Current Implementation

The CLI implementation is already complete for the core local workflow:

- [apps/cli/src/cli.ts](../../apps/cli/src/cli.ts) provides `dso pull`, `dso generate`, `--help`, and `--version`.
- [pull.ts](../../apps/cli/src/commands/pull.ts) downloads and verifies a signed release before writing the cache.
- [generate.ts](../../apps/cli/src/commands/generate.ts) reads the cache, re-verifies the envelope, and generates `tokens.json` and `tokens.css`.
- [trust-file.ts](../../apps/cli/src/config/trust-file.ts) loads an independent local Ed25519 public-key trust file.
- [atomic-artifacts.ts](../../apps/cli/src/output/atomic-artifacts.ts) stages both generated artifacts and replaces them transactionally.
- The cache and generated artifacts are protected from the same-process and on-disk verification failures described in the CLI usage document.

The current CLI is a monorepo workspace package rather than a publishable npm package:

| Area | Current implementation | npm-package gap |
| --- | --- | --- |
| Package name | `@repo/cli` | Replace it with a public or scoped distribution name |
| Package visibility | `"private": true` | Set package visibility for the selected registry policy |
| Version | `0.0.0` | Use a release package version and publication workflow |
| Executable | `"dso": "./dist/cli.js"` | Retain it only if the published entrypoint is standalone and executable |
| Runtime modules | Imports `@repo/cli`, `@repo/generator`, `@repo/release-protocol`, and `@repo/contracts` | Bundle these modules or publish the runtime dependencies under stable package names |
| Build output | Emits JavaScript and declarations in `apps/cli/dist` | Add package staging and verify exactly what `npm pack` contains |
| Internal build dependencies | Prebuild compiles generator and release-protocol workspaces | Replace workspace-only assumptions or retain them behind a package-only bundle build |
| Package metadata | No `license`, `description`, `files`, `engines`, or `repository` metadata | Add npm discovery, compatibility, and packaging metadata |
| Dependency declaration | Internal packages use `"*"` workspace dependencies | Remove publish-time workspace ranges or bundle internal code |
| Distribution artifacts | Only repository build output is present | Add a generated tarball and an installed-package smoke test |
| CI | Pull requests run Turborepo type checks | Add build, CLI smoke, tarball, test, and release-policy checks |
| Publication | No publish script or workflow | Add an authenticated, tagged, repeatable npm publication workflow |
| Trust key setup | Trust file is required at verification time | Provide and document a secure production key-distribution and rotation procedure |
| Package support | No deprecation, support window, or Node policy | Decide supported Node and operating-system ranges |

## Recommended Distribution Shape

Bundle the CLI and all repository-owned runtime code into one executable package.

This is the preferred initial shape because the package does not need to publish internal `@repo/*` packages or retain monorepo-only workspace resolution. The bundle should include:

- CLI argument parsing
- Pull and cache implementations
- Ed25519 verification
- Envelope parsing
- Contract validation
- Token generator
- JSON and CSS rendering

The package should expose no internal library exports and should ship only the executable entrypoint and required documentation.

Node.js 18 or later is consistent with the existing repository engine declaration and the CLI's use of global `fetch` and standard Node APIs. The final supported range must be enforced in `package.json` and smoke-tested before publication.

Bundling requires a package-only build command and a corresponding dev dependency. The implementation must not publish source imports that require the monorepo workspace layout. TypeScript declaration generation is optional for an executable-only package and should not be mistaken for runtime package readiness.

An alternative is to publish every internal package, but that creates an unnecessary public dependency graph and exposes internal package names and compatibility contracts. It should not be used for the first production release.

## Policy Decisions Required Before Implementation

The following items require an explicit project decision. They are not implementation details that the publisher should choose opportunistically.

| Decision | Options | Recommended initial policy |
| --- | --- | --- |
| Package name | Unscoped `dso`, unscoped `dso-cli`, scoped organization package | Published with the account-owned scope `@jin_kim/dso-cli` after npm rejected `dso-cli` as too similar to existing package names |
| Package visibility | Public or private npm package | Public for an open distribution package; private only if npm organization access is an intentional product requirement |
| Registry | npm public registry or private registry | npm public registry for the initial consumer workflow unless credentials and access are to be restricted |
| Initial version | `0.x`, `1.0.0`, or generated version | `1.0.0` only after the package packaging contract is stable; otherwise `0.1.0` or a documented prerelease |
| Version source | Hand-set, tag-derived, or Changesets | Tag-derived or Changesets-based immutable versions; never republish an existing version |
| Release trigger | Every merge, GitHub Release, or tag | Publish only from an approved Git tag or GitHub Release, after CI and tarball validation |
| Node support | 18+, 20+, or LTS matrix | Node.js 18+ in the package metadata, with CI smoke testing on maintained 18 and 20+ runtimes |
| Trust key distribution | Package resource, separate docs, secure key portal, or operator-installed file | Keep public keys outside the signed envelope and package one documented key-distribution mechanism; automate key rotation only after that mechanism is defined |
| Key rotation | Retain one key or accept a key map | Trust file supports multiple key IDs; publishers may rotate by adding the new key while retaining the old key until cache and releases are migrated |
| CLI API key distribution | Environment variable only or environment plus package config | Keep `DSO_API_KEY` environment-only; never add key flags or persist it in package configuration |
| npm authentication | Long-lived token or trusted publishing | Use GitHub Actions OIDC trusted publishing or short-lived credentials; do not use a repository secret in normal package publication |
| Provenance | npm provenance enabled or not | Enable npm provenance for registry-supported publication and retain the matching source commit/tag |
| License | MIT or project-specific license | Record an explicit license chosen by the project owner; do not publish until package metadata is explicit |
| OS support | Native-independent package or platform binaries | Initial package is platform-independent JavaScript and uses Node.js native crypto and filesystem APIs |

## Decided Policy

- Package name: `@jin_kim/dso-cli`
- Package visibility: public npm package
- Registry: npm public registry
- Initial version: `0.1.0`
- License: MIT
- Trust-key distribution: private operator-controlled approval channel; consumers install public keys locally

These decisions are the minimum package contract established for the first implementation step. The remaining npm publication, Node support, trust-key distribution, authentication, provenance, and operating decisions remain open.

Until these policy decisions are recorded, the implementation should remain local and not publish an accidental package name or public dependency contract.

## Implementation Steps

### 1. Establish the package contract

1. Decide the package name and npm owner.
2. Decide public versus private registry distribution.
3. Decide the license and initial semantic version.
4. Set `private: false` or remove `private`.
5. Set `name`, `version`, `description`, `license`, `repository`, `engines`, and `bin`.
6. Add `files` to publish only the package entrypoint and necessary documentation.
7. Replace workspace `"*"` runtime dependencies with no internal runtime dependencies if the package is bundled.

Acceptance criteria:

- `npm pack --dry-run` produces only the approved package surface.
- No `@repo/*` import remains in the entrypoint or published runtime files.
- Package metadata identifies the executable as `dso`.

### 2. Add a standalone package build

Implementation status: completed. The CLI now has an esbuild package entrypoint and passed an installed-tarball smoke test outside the repository. Publishing and CI publication remain separate steps.

1. Add an executable bundler appropriate for the repository's Node toolchain.
2. Bundle `src/cli.ts` and repository-owned runtime code into `dist/cli.js`.
3. Mark Node built-ins and platform behavior correctly.
4. Preserve an executable shebang and set executable permissions on the published entrypoint.
5. Remove package-only imports that require source-only workspace resolution.
6. Keep the existing source build and tests as the development build.

Acceptance criteria:

- The bundle starts outside the repository workspace.
- `dso --help` and `dso --version` succeed.
- `pull` and `generate` work from a clean installed package.
- The Node executable cannot depend on files under `apps/` or `packages/`.

### 3. Separate package release from monorepo build release

Implementation status: completed. The CLI now has package-only build and tarball validation scripts, plus CI tarball validation. npm publication remains separate.

1. Add a package-only build script.
2. Add a `prepack` hook that builds and verifies the distributable.
3. Add a `pack:check` or equivalent script that inspects the tarball.
4. Do not use Workbench build environment variables as package publication inputs.
5. Use a deterministic package version and immutable tag or release source.

Acceptance criteria:

- `npm pack` succeeds from a clean checkout.
- Repeated packing from the same source produces the same executable contract.
- The tarball contains no source maps, private keys, API credentials, test fixtures, or environment files.

### 4. Add install and CLI smoke tests

Implementation status: completed. CI now validates an isolated tarball install and invokes help, version, unknown-command, and offline signed-envelope generation against the installed executable. Production `dso pull` remains an explicit environment smoke test rather than a package-only CI dependency.

1. Build and pack the package in CI.
2. Install the tarball in an isolated temporary directory.
3. Verify `dso --help` and `dso --version`.
4. Verify unknown commands and usage errors.
5. Verify `dso generate` from a locally signed test envelope and cache.
6. Verify the package generates only `tokens.json` and `tokens.css`.
7. Run an optional pull smoke test against a dedicated test endpoint with a test API key and test public key.

Acceptance criteria:

- No monorepo `node_modules` or workspace links are required.
- The package works on each supported Node version.
- Offline generation succeeds only with the expected trust file.
- Cache and generated-artifact behavior matches the existing CLI integration tests.

### 5. Define production trust-key distribution

Implementation status: completed. Trust keys are distributed by an approved operator-controlled channel and installed as a local consumer trust file. The package does not contain trust anchors or private signing keys.

1. Define how consumers receive the public trust file.
2. Publish the key ID and PEM public key through an operator-controlled channel separate from the release response.
3. Document exact file format and default/trust-file path behavior.
4. Test the old-key/new-key overlap used during signing-key rotation.
5. Define when an old key becomes invalid and how cached releases remain accessible.

Acceptance criteria:

- A consumer can configure one or more public keys without adding private key material.
- Removing an old key fails re-verification only after the approved rotation cutoff.
- Malformed, private, empty, duplicate, or unknown key configurations remain rejected.

This package distribution step must not teach clients to obtain trust anchors from the release envelope itself.

### 6. Add npm publication CI

Implementation status: completed for workflow automation. `cli-v*` tags trigger [npm-cli-release.yml](../../.github/workflows/npm-cli-release.yml), require npm CLI trusted publishing setup, and publish only after tests and tarball smoke checks. Initial package ownership and trusted-publisher configuration remain operator prerequisites.

Before enabling automated publication:

1. Authenticate the npm operator account and confirm ownership of the public `@jin_kim/dso-cli` package name.
2. Configure npm trusted publishing for `JinKim1011/dso`, workflow `npm-cli-release.yml`, and the npm package `@jin_kim/dso-cli`.
3. For the first ever package publication, follow npm's package-claim or initial-publication requirement before trusted-publisher automation can be configured. Do not add a persistent npm token to repository secrets unless a separately approved fallback is adopted.
4. Use only the `cli-v<package-version>` tag format. Example: package `0.1.0` is released by tag `cli-v0.1.0`.

The publication workflow cannot create or claim package ownership. It only publishes an already approved package version after repository CI checks pass.

1. Extend CI to run CLI tests and the standalone package smoke test.
2. Add a separate publication workflow that is runnable only for approved release tags or GitHub Releases.
3. Use OIDC trusted publishing or narrowly scoped short-lived npm credentials.
4. Require package build and smoke checks before npm publication.
5. Reject publication when the package version already exists.
6. Generate and publish npm provenance when supported.

Acceptance criteria:

- A pull request cannot publish to npm.
- A release tag cannot publish without successful build, test, and package verification.
- The published package commit/tag is identifiable.
- npm publish failures are visible and do not claim successful package deployment.

The existing CI workflow currently runs type checks only. CLI tests, package build, tarball inspection, installed-package smoke tests, and npm publication are all separate additions.

### 7. Publish and smoke-test the package

Publication status: verified. GitHub Actions run [48071999408](https://github.com/JinKim1011/dso/actions/runs/48071999408) published `@jin_kim/dso-cli@0.1.1` through Trusted Publishing with provenance. npm registry verification confirms `latest` is `0.1.1`, and a clean environment installed exact `0.1.1` and returned `dso --version` = `0.1.1`. Production `dso pull` remains a separate smoke test requiring an authorized API key and the distributed public trust file.

1. Publish the initial approved version from the release workflow.
2. Install the exact published version in a clean environment.
3. Run `dso --help` and `dso --version`.
4. Run `dso pull` against Production with an intentionally scoped test API key.
5. Run `dso generate --release <release-id> --force` with the Production public trust file.
6. Compare the generated output with repository test expectations and verify no extra managed files are produced.

Acceptance criteria:

- The exact npm version installs successfully.
- Pull returns only a cache file containing the verified release envelope.
- Generate creates deterministic `tokens.json` and `tokens.css`.
- Existing cache, signature, key, network, and overwrite failure behavior remains unchanged.

### 8. Operate releases and support users

1. Document installation and upgrade commands in the CLI usage guide.
2. Publish npm `README.md` content with pull, generate, trust-file, API-key, and cache setup.
3. Define a package deprecation policy for superseded major versions.
4. Record the npm owner and the project operator responsible for publication.
5. Define release rollback: packages cannot be safely mutated after publication; deprecate or publish a higher patch version.
6. Rotate npm publishing credentials and signing trust keys according to separate schedules.

## Verification Matrix

| Capability | Verification |
| --- | --- |
| Standalone package build | Tarball installed in a directory with no repository workspace |
| Executable resolution | `npx dso --help` and `dso --help` |
| Pull verification | Focused pull integration tests plus Production smoke test |
| Cache re-verification | Generate integration tests plus cache-tampering tests |
| Signed envelope verification | Existing release-protocol and CLI verification suites |
| Artifact generation | Existing generator and CLI integration suites |
| Runtime dependencies | No monorepo or private workspace package dependency in the installed package |
| npm metadata | `npm pack --dry-run`, `npm view`, and tarball inspection |
| Publication security | Provenance, approved tag, CI checks, scoped credential, and audit evidence |

## Out of Scope

The npm package does not move application database operations, signing private keys, API-key creation, or publish authorization into the consumer repository.

The package also does not:

- publish Workbench releases
- create API keys
- expose signing private keys
- validate trust by accepting a public key returned in the release response
- replace the local trust file
- replace the existing published-release HTTP contract

Those responsibilities remain in the Workbench, local operator tooling, and consumer configuration described by the existing design and security documents.