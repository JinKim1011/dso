# Project Creation

Find relevant reads in:

- [Authorization](../../packages/application/src/services/authorization.ts) for project membership and role checks
- [Project repository](../../packages/db/src/repositories/projects.ts) for project persistence
- [Membership repository](../../packages/db/src/repositories/memberships.ts) for project membership persistence
- [Seed data](../../packages/seed-data/valid-seed.ts) for the current demo data and token-type baseline
- [Staged draft storage](../../apps/workbench/features/tokens/adapters/storage/staged-draft-storage.ts) for project-isolated browser drafts
- [Workbench layout](<../../apps/workbench/app/(workbench)/layout.tsx>) for the current fixed-project dependency

## Responsibility

Define the implementation scope for authenticated project creation and project-isolated Workbench access.

This scope includes:

- Project creation
- Project selection and switching
- Project-isolated data loading
- Project name editing by project admins
- A read-only project-membership view

Project deletion and archiving are excluded.

## Policy

### Project creation

- Every authenticated user may create a project.
- The creator is inserted as an `admin` member in the same transaction as the project.
- Project creation does not require a separate owner role.
- Project names and slugs must be globally unique.
- Project names are limited to `CONTRACT_LIMITS.projectName`, currently 200 characters.
- Project slugs are limited to `CONTRACT_LIMITS.projectSlug`, currently 100 characters.

### Slug

The slug is generated from the project name:

1. Trim the name.
2. Convert it to lowercase ASCII.
3. Replace whitespace and unsupported punctuation with hyphens.
4. Remove leading and trailing hyphens.
5. Reject an empty result.
6. Reject the creation or rename if the generated slug already exists.

Do not append a numeric suffix or random UUID suffix. The slug must remain a derived, predictable, globally unique value.

When an admin changes the project name, the slug is regenerated from the new name. A rename is rejected if the regenerated slug is already used by another project. Renaming a project to the same name is allowed and keeps the same slug.

This is a user-facing derived slug, not an arbitrary manual slug field in the first scope.

### Initial project data

A newly created project contains the default token-type hierarchy but no demo tokens or demo token references.

The current [valid-seed.ts](../../packages/seed-data/valid-seed.ts) is demo seed data. It must not become a general project-creation template with different responsibilities.

Use a separate canonical default-token-type template that:

- Defines the token types in the current seed hierarchy, including categories and parent relationships.
- Assigns new IDs and the new project ID when cloned for a project.
- Does not copy the Demo project, users, tokens, references, components, document templates, releases, or demo values.

The existing Demo seed should continue to provide the Demo project and its sample tokens. Its token types should be generated from the same canonical default template so Demo and newly created projects share one maintainable type hierarchy.

Future changes to token types must update the canonical default template and the demo fixture explicitly. There must be no separate "Demo type" and "real project type" template with duplicated hierarchy definitions.

### Entry after creation

After successful project creation, redirect the user to the project's first token screen, `/projects/[projectId]/tokens/color`.

The created project should open immediately with its default token-type hierarchy. It should not default to API key settings or the project list.

### Name editing

Project name editing is included in Settings > General.

- Only a project `admin` may edit the name.
- Existing settings navigation visibility must follow the existing role policy used by settings features.
- Editors and publishers may open settings only when that feature's existing access policy allows it, but they cannot edit the project name.
- A name conflict or slug conflict returns a validation/conflict response and leaves the existing name and slug unchanged.

## Project isolation policy

Project identity must come from a project route, not `DSO_WORKBENCH_PROJECT_ID`.

The Workbench routes should use project IDs in the URL. The recommended route shape is:

- `/projects`
- `/projects/[projectId]/tokens/[category]`
- `/projects/[projectId]/tokens/staged`
- `/projects/[projectId]/settings/general`
- `/projects/[projectId]/settings/api-keys`

If a project ID is not present in a flat route during migration, redirect to the user's selected project or `/projects`. Do not retain `DSO_WORKBENCH_PROJECT_ID` as a runtime project selector.

The project layout must:

1. Authenticate the session.
2. Extract and validate the project UUID.
3. Require project membership.
4. Load the project, current membership role, and project list needed by the Workbench shell.
5. Reject missing membership and redirect to `/projects?reason=project-access-denied`.

The layout responsibilities must be split by route boundary so that settings and project-selection UI do not load token-specific data:

```text
app/projects/[projectId]/
  layout.tsx             # session, project UUID, membership, project shell context
  tokens/
    layout.tsx           # token graph, staged context, token-scoped project data
    [category]/page.tsx
    staged/page.tsx
  settings/
    layout.tsx           # project role and settings navigation
    general/page.tsx
    api-keys/page.tsx
```

The project layout is responsible for shared project context and the Workbench shell. It must not load token types, tokens, references, or staged state. The token layout loads project token data and owns the `StagedContextProvider`; it must remount when the project ID changes. The settings layout loads or receives only project and role context required by settings navigation, and settings pages load their own feature data.

This split prevents Settings routes from becoming coupled to token graph loading and keeps project switching in one consistent route hierarchy.

The Staged Context Provider and localStorage must remain keyed by project ID. A draft for one project must not be visible or published in another project.

Publish, API key, staged-change, release, and settings requests must validate the selected project ID against the authenticated membership.

## Implementation plan

### Required decision gates before implementation

Implementation must not begin or choose an unresolved policy by inference. Before each gate is started, the implementing agent must present the options, their tradeoffs, and a recommended default to the user. The agent must wait for the user's decision and record the result in this document before changing code.

The implementing agent may correct documentation links or factual errors found by reading the repository, but it must not independently finalize any item listed in this section.

The following decisions are required:

1. Canonical default token-type template location.
   - Option A: `packages/seed-data/default-token-types.ts`
   - Option B: `packages/contracts/seed/default-token-types.ts`
   - Option C: `packages/db/src/seed/default-token-types.ts`
   - Selected: Option A.
   - Selected file name: `packages/seed-data/empty.ts`
   - The file contains the canonical empty-project token-type template and must not contain demo projects or demo tokens.
   - Runtime project creation may import this template only if the package boundary remains acceptable. Otherwise, the shared template domain must be moved and `valid-seed.ts` must consume the same implementation.

2. Dynamic route migration and Next.js 16 route parameters.
   - The decision is whether to migrate all project-scoped routes in one Stage 2 delivery or in smaller route slices.
   - Recommendation: migrate the project layout and token routes first, then settings routes, while preserving no alternate fixed-project loader.

3. Project creation UI location and entry flow.
   - Option A: add the creation form to `apps/workbench/features/projects/components/project-create-button.tsx` and `project-create-popover.tsx`, then assemble the trigger in `ProjectsView`.
   - Option B: add a dedicated `/projects/new` route and create view.
   - Selected: Option A.
   - `ProjectsView` assembles the create button and `ProjectList`.
   - `ProjectList` remains responsible only for listing and selecting projects.
   - The popover receives only a project name field.
   - The UI uses existing success and failure toast patterns after creation completes.

4. Name editing and member viewing delivery.
   - Option A: include both in Stage 2 before project switching is verified.
   - Option B: verify project creation and switching first, then add Settings as a separate Stage 3.
   - Recommendation: Option B. Project routing and project isolation are more important blockers; Settings features should start only after dynamic project context is stable.

5. Project creation response redirect timing.
   - Option A: redirect to `/projects/[projectId]/tokens/color` immediately after creation.
   - Option B: use `/projects` until Stage 2 dynamic routing is complete, then switch to the token route.
   - Selected behavior: Option B for Stage 1, with final behavior Option A after Stage 2.
   - Stage 1 has no project-specific route yet, so project creation returns the created project and Stage 1 UI can remain on `/projects`.
   - This is a temporary compatibility behavior, not the final product behavior.
   - Stage 2 removes the compatibility behavior and changes successful creation to redirect directly to `/projects/[projectId]/tokens/color`.

Each decision must record:

- The selected option
- The reason for the decision
- The files affected
- The migration or fallback behavior
- Whether a later policy change is expected

### Canonical template location

The selected template location is `packages/seed-data/empty.ts`.

- `packages/seed-data/empty.ts`
- `packages/seed-data/empty.test.ts` may be added for cloning behavior

The module must export a function that clones the canonical token-type hierarchy for a project ID and generates fresh token-type IDs.

The module must not import the seeded Demo project, users, tokens, references, components, document templates, or releases. It must contain only token-type structure and parent relationships.

`packages/seed-data/valid-seed.ts` must import the same canonical template instead of duplicating token-type definitions. If runtime project creation imports seed-only package code, the template boundary must be moved to a domain package chosen in the decision gate instead.

Demo seed behavior must remain explicit:

- Demo receives demo project data and demo tokens.
- A newly created project receives cloned token types and no tokens.
- Both project types use the same canonical hierarchy template.

### Next.js 16 dynamic route parameters

The implementation must use Next.js 16 server-component route parameter handling.

For server layouts and pages, `params` is awaited:

```tsx
export default async function ProjectLayout({
  params,
  children,
}: {
  params: Promise<{ projectId: string }>;
  children: React.ReactNode;
}) {
  const { projectId } = await params;
  // Load project context.
  return <>{children}</>;
}
```

For dynamic page components, use the same pattern:

```tsx
export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  // Load or authorize the page.
  return null;
}
```

Do not read `params.projectId` synchronously, pass `params` directly to a client component, or use a legacy synchronous params cast.

The project layout must call `requireProjectAccess` or a shared project loader once for the shared project shell. Token and settings layouts must consume shared project context or pass the route project ID explicitly. They must not reload the project membership for the same layout boundary.

### Delivery stages

The first delivery is split into two sequential stages:

**Stage 1 - Project creation**

1. Add project contracts and validation.
2. Add canonical default token-type cloning.
3. Add the atomic project creation service and API route.
4. Add the project creation UI.

Stage 1 may continue to use the fixed project layout after creation for compatibility. After a successful creation, Stage 1 must keep the user on `/projects` or refresh the project list instead of navigating to a project route that does not exist yet.

Stage 1 implementation tasks must be separated into independently runnable commits or sessions:

- Contract and validation task
- Repository and application transaction task
- API route task
- Project creation UI task
- Verification task

Stage 1 is complete only when all of the following are true:

- An authenticated user can create a project.
- The creator receives `admin` membership atomically.
- The project contains the canonical token-type hierarchy.
- The project contains no demo tokens or references.
- A duplicate name or slug is rejected.
- Creation returns the project ID and redirects according to the selected entry behavior.

Before changing Stage 1 code, the implementing agent must ask the user for the canonical template location and project creation UI location.

**Stage 2 - Project isolation and switching**

1. Replace `DSO_WORKBENCH_PROJECT_ID` with project route IDs.
2. Move shared project shell context under `app/projects/[projectId]/layout.tsx`.
3. Move token-specific loading and staged state under `app/projects/[projectId]/tokens/layout.tsx`.
4. Move settings routes under `app/projects/[projectId]/settings/` and keep settings navigation role-aware.
5. Activate the project list and header project switch.
6. Verify project-scoped loading, staged drafts, publishing, API keys, and settings.

Do not add General name editing or read-only member settings inside Stage 1 unless both project routing and project membership context are already available. Stage 1 is still responsible for the creator receiving `admin`, while name editing and member viewing belong to the project-settings work in Stage 2.

Stage 2 implementation tasks must be separated:

- Dynamic project layout and route migration task
- Token layout and staged context migration task
- Project list and header switch task
- Settings layout and navigation migration task
- Project isolation verification task

A separate Stage 3 is allowed for project name editing and read-only member settings. The name editing and member listing decisions must be confirmed before Stage 3 starts.

### Step dependencies

The implementation must preserve the repository's existing package boundaries and route behavior.

1. Contract and validation changes come before API and UI changes.
2. Database operations and application services come before HTTP routes.
3. The project layout and dynamic routes must be completed before switching project URLs in the UI.
4. The project layout must provide only shared project and role context. Token and settings layouts must not duplicate project membership loading unless a mutation or server page has a route-specific authorization check.
5. Name editing and read-only member settings require the dynamic project layout to provide the selected project and membership role.
6. Project creation can be implemented before project switching only if the response redirects to `/projects` and does not depend on a new project route. For end-to-end delivery, creation and project routing should be completed together.

Do not retain `DSO_WORKBENCH_PROJECT_ID` as a runtime fallback after dynamic routing is active. It remains a deployment compatibility concern only until existing flat routes are removed or redirected.

### 1. Contracts

Add project operation contracts for:

- `CreateProjectRequest`
- `CreateProjectResponse`
- `RenameProjectRequest`
- `RenameProjectResponse`
- `ProjectListItem`

Use the authenticated session user ID as the creator and never accept `userId`, `role`, or `projectId` as a trusted creator field.

Add validation for required name, name length, generated slug length, invalid slug characters, duplicate name, and duplicate slug.

Keep project requests in `packages/contracts/operation.ts`, add project parsers under `packages/contracts/validation/operations/`, and export the parser through the existing package entry pattern.

Reuse `validateLimitedStringField`, `validateUuidField`, `collectUnknownFields`, and `invalidRequestBody` from `packages/contracts/validation/operations/common.ts`.

Project names do not currently have a dedicated request validator or conflict error. Add a dedicated project slug validator rather than reusing `validateIdentifierString` unchanged. The slug policy requires lowercase ASCII and hyphen separators, while `validateIdentifierString` also permits broader identifier characters.

Add application errors for:

- `ProjectNameConflictError`
- `ProjectSlugConflictError`

Map them to HTTP `409` responses in `apps/workbench/src/server/api-error.ts`.

### 2. Database and application service

Add project repository operations for:

- Insert and find projects
- Check name and slug uniqueness
- Rename a project by project ID
- List memberships with user profile details for a read-only settings view

Name and slug uniqueness already exist as database constraints in `database/migrations/007_add_constraints.sql`. Repository checks improve the API response, but the database constraints remain the race-safe source of truth.

The repository must translate the existing database unique violations into the application conflict errors. Do not depend only on preflight checks.

Add `updateProjectNameAndSlug` only if project name editing is implemented in the same delivery. The first creation and isolation delivery can omit rename operations.

Add `listProjectMembersWithUsers` by joining `project_members` to `users`. This is a read-only query and must not reuse seed-only or mutation repository patterns.

Add project creation to `packages/application/src/services/` using `withTransaction` because project creation is not yet locked by `withProjectTransaction`; the project row does not exist until creation completes.

Add a project creation service that runs in one transaction:

1. Lock or preflight name and slug uniqueness.
2. Insert the project.
3. Insert the creator as `admin`.
4. Clone the canonical default token types with the new project ID.
5. Insert an audit event for project creation.
6. Return the project.

Use the project transaction only after the project exists. Project creation also needs row insertion to be atomic, so the complete operation must use a database transaction.

Audit project creation using the existing generic audit event repository. Add stable action names before implementation, for example `project.created` and `project.renamed`. The audit metadata constraint currently permits metadata only for `token.batch_saved`; project creation and rename must therefore use `metadata: undefined`, `resourceType: "project"`, and `projectId: project.id`.

Add a project rename service that:

- Requires `admin` membership.
- Generates the new slug.
- Checks name and slug uniqueness.
- Updates name and slug atomically.
- Records an audit event.

### 3. HTTP API

Add mutation routes for project creation and project rename:

- `POST /api/projects`
- `PATCH /api/projects/[projectId]`

The routes must follow the existing API patterns:

- Session authentication
- Trusted origin and CSRF checks for mutations
- JSON media-type validation
- Standard invalid-request and API error responses
- Production rate limiting where existing mutation policies require it
- `Cache-Control: no-store`

Creation returns `201`. Rename returns `200`.

Name and slug uniqueness conflicts should use explicit conflict codes rather than generic validation errors.

Add `project-create` and, if rename is implemented, `project-rename` to `RateLimitPolicyName` and `RATE_LIMIT_POLICIES` in `apps/workbench/src/server/rate-limit.ts`. Creation should be limited per authenticated user. Rename should be limited per user and project.

### 4. Workbench routing

Project creation UI must not be implemented in a server-only project page or an unrelated settings route. The recommended files are:

- `apps/workbench/features/projects/components/project-create-button.tsx`
- `apps/workbench/features/projects/components/project-create-popover.tsx`
- `apps/workbench/features/projects/components/project-list.tsx`
- `apps/workbench/features/projects/views/projects-view.tsx`
- `apps/workbench/features/projects/hooks/use-create-project.ts`
- `apps/workbench/app/api/projects/route.ts`

The UI must be a client component when it opens a popover and submits the mutation. The project page remains a server component that loads the authenticated user's accessible projects.

The creation flow must be:

1. The user opens the project create button on `/projects`.
2. The user enters a project name.
3. The client submits `POST /api/projects` with `{ name }` only.
4. The response returns the created project ID.
5. Stage 1 refreshes the accessible project list and shows a success toast. The user remains on `/projects`.
6. Stage 2 changes successful creation to navigate directly to `/projects/[projectId]/tokens/color`.
7. Stage 1 and Stage 2 both show a failure toast for duplicate name, duplicate slug, validation failure, and request failure.

The project create button and popover are assembled in `ProjectsView`, not in `ProjectList`. `ProjectList` receives no project creation UI composition.

Do not send a user ID, role, slug, or project ID in the creation body. Slug generation and creator membership are server responsibilities.

Replace `DSO_WORKBENCH_PROJECT_ID` project selection with project ID routing.

Update:

- Project list to activate every accessible project.
- Project switch to navigate to the selected project.
- Project layout to resolve and authenticate the project route parameter.
- Token layout to load token graph data and own the staged context.
- Settings layout and pages to resolve the project route parameter and role.
- Project-not-found and membership-denied behavior.
- Staged provider remount behavior so switching project IDs loads the correct draft and base model.

Keep `app/projects/page.tsx` as the project-selection route.

Move shared project shell context under `app/projects/[projectId]/layout.tsx`. Move token graph loading and staged state under `app/projects/[projectId]/tokens/layout.tsx`. Move or recreate project-scoped settings pages beneath `app/projects/[projectId]/settings/`.

Existing flat routes under `app/(workbench)/tokens/*` and `app/(workbench)/settings/*` must not remain as alternate project loaders. Either remove them after migration or convert them to redirects that require a selected project. There must be only one project membership and project shell-loading implementation.

The project switch and project list must stop using `configuredProjectId`. They must receive the selected project route ID and navigate to `/projects/[projectId]/tokens/color`.

The settings links in `settingsNavigationItems` must include the dynamic project ID rather than fixed `/settings/*` paths.

### 5. Settings

Name editing and read-only member viewing must be separate implementation tasks.

**Name editing task**

- Add a project rename mutation under `PATCH /api/projects/[projectId]`.
- Add the form to `apps/workbench/features/settings/views/settings-view.tsx` or a dedicated `general-project-settings-view.tsx`.
- Add a client hook only if API mutation state is needed.
- Render the form only for `admin`.
- Preload the selected project name from the dynamic project layout or General settings page.
- On success, refresh or navigate with the unchanged project ID and new project name.

**Read-only member task**

- Add `listProjectMembersWithUsers` to the memberships repository.
- Add a read-only application query or service.
- Add `GET /api/projects/[projectId]/members`.
- Add `apps/workbench/app/projects/[projectId]/settings/members/page.tsx`.
- Add a Members view and table component under `apps/workbench/features/settings/members/`.
- Add only email and role columns, or add a clearly confirmed membership-created timestamp.
- Do not add add, remove, invite, or role-change controls.
- Do not mutate membership in this task.

Add project name editing to General settings.

The form must be rendered only when the current membership role is `admin`, following the existing settings menu policy. Other settings may remain visible according to their existing role requirements.

The first scope also adds a read-only Members menu:

- List project membership with email and role.
- Do not provide add, remove, or role-change actions.
- Membership changes remain a manual database/operator process.

Settings navigation is currently static and has no role filtering. It must accept the project role or be connected to a project settings layout that filters menu items before rendering.

General settings needs the selected project and rename mutation; it must not read `DSO_WORKBENCH_PROJECT_ID`.

API key settings already enforce `admin` membership in the server page. It must be moved under the dynamic project route and pass the route project ID rather than `getWorkbenchProjectId()`.

### 6. Verification

Required unit and integration coverage:

- All authenticated users can create projects.
- Creator membership is inserted as `admin`.
- Project and member creation roll back together on failure.
- Duplicate project names are rejected.
- Duplicate slugs are rejected.
- Name rename regenerates the slug.
- Slug conflict is rejected without changing the project.
- Non-admin users cannot rename a project.
- A project created by a user has no sample tokens.
- A project created by a user contains the canonical default token-type hierarchy.
- Demo seed and newly created projects use the same canonical hierarchy template.
- User A cannot load or mutate User B's project.
- Project switching remounts the correct staged context.
- Draft and pending-publish storage remain isolated per project.
- Publish and API-key operations continue to validate submitted project membership.
- Project creation cannot create a project with an empty or invalid slug.
- Project rename cannot change a project without `admin` membership.
- Dynamic project route access denies users without membership.
- Existing flat routes do not bypass project membership or continue loading the fixed environment project.
- Settings routes do not load or initialize token graph and staged draft state.
- Switching project IDs remounts the token layout and staged context for the selected project.
- The project creation button submits only the project name and shows a success or conflict state.
- Creation redirects to the first token screen after dynamic routing is complete.
- Project list entry behavior refreshes or navigates according to the confirmed Stage 1 or Stage 2 behavior.
- Settings name editing is unavailable to editor and publisher roles.
- Members settings renders only read-only membership rows.

## Explicit exclusions

Keep these features outside this plan:

- Project deletion
- Project archiving
- Project member invitations
- Member adding, removal, or role changes
- User registration changes
- Project ownership transfer
