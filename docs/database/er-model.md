# DSO ER model

This document defines the database structure: entities, keys, and relationships.

Find relevant reads in:

- [migration verification](./migration-verification.md) for the implemented result
- [published release API contract](./published-release-api.md) for the database snapshot exposed to clients
- [workbench local development](./workbench-local-development.md) for PostgreSQL and workbench setup
- [implemented security measures](../security/implemented-security-measures.md#audit-events) for implemented security-event rules.

## ERD

The implemented domain model contains 14 entities (tables). `migration_history` is migration infrastructure, not a domain entity.

```mermaid
erDiagram
    PROJECTS ||--o{ RELEASES : owns
    PROJECTS ||--o{ PUBLISH_REQUESTS : scopes
    PROJECTS ||--o{ TOKEN_TYPES : owns
    PROJECTS ||--o{ TOKENS : owns
    PROJECTS ||--o{ COMPONENTS : owns
    PROJECTS ||--o{ DOCUMENT_TEMPLATES : owns
    PROJECTS ||--o{ PROJECT_MEMBERS : has
    PROJECTS ||--o{ API_KEYS : scopes
    PROJECTS o|--o{ AUDIT_EVENTS : contains
    RELEASES ||--o| RELEASE_SNAPSHOTS : snapshots
    RELEASES ||--o| PUBLISH_REQUESTS : created_by

    TOKEN_TYPES o|--o{ TOKEN_TYPES : parent_of
    TOKEN_TYPES ||--o{ TOKENS : classifies

    TOKENS ||--o{ TOKEN_REFERENCES : referencing_token
    TOKENS ||--o{ TOKEN_REFERENCES : referenced_token

    COMPONENTS ||--o{ DOCUMENT_TEMPLATES : has
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ PROJECT_MEMBERS : joins
    USERS o|--o{ AUDIT_EVENTS : performs
    USERS ||--o{ PUBLISH_REQUESTS : submits

    PROJECTS {
        uuid id PK
        text name
        text slug UK
        timestamp created_at
    }

    USERS {
        uuid id PK
        text email UK
        text password_hash
        timestamp created_at
    }

    RELEASES {
        uuid id PK
        uuid project_id FK
        text version
        text status
        timestamp published_at
        timestamp created_at
    }

    RELEASE_SNAPSHOTS {
        uuid release_id PK, FK
        jsonb token_types
        jsonb tokens
        jsonb reference_data
        jsonb components
        jsonb templates
        timestamp created_at
    }

    PUBLISH_REQUESTS {
        uuid project_id PK, FK
        uuid user_id PK, FK
        uuid request_id PK
        text request_hash
        uuid release_id FK
        jsonb response_data
        timestamp created_at
    }

    SESSIONS {
        uuid id PK
        uuid user_id FK
        timestamp created_at
        timestamp expires_at
    }

    PROJECT_MEMBERS {
        uuid project_id PK, FK
        uuid user_id PK, FK
        text role
        timestamp created_at
    }

    API_KEYS {
        uuid id PK
        uuid project_id FK
        text name
        text key_identifier UK
        text key_hash
        text scope
        timestamp expires_at
        timestamp revoked_at
        timestamp created_at
    }

    AUDIT_EVENTS {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        text action
        text resource_type
        uuid resource_id
        jsonb metadata
        timestamp created_at
    }

    TOKEN_TYPES {
        uuid id PK
        uuid project_id FK
        uuid parent_type_id FK
        text name
        text category
        text kind
    }

    TOKENS {
        uuid id PK
        uuid project_id FK
        uuid token_type_id FK
        text name
        text css_var
        jsonb value
    }

    TOKEN_REFERENCES {
        uuid referencing_token_id PK, FK
        uuid referenced_token_id PK, FK
        uuid project_id FK
        text slot PK
    }

    COMPONENTS {
        uuid id PK
        uuid project_id FK
        text name
        text slug
        text description
        text document_path
    }

    DOCUMENT_TEMPLATES {
        uuid id PK
        uuid project_id FK
        uuid component_id FK
        text name
        text content
    }
```

## Cardinality and relationship notes

- A project owns releases, publish requests, token types, tokens, components, document templates, project memberships, API keys, and project-scoped audit events.
- A release has at most one release snapshot.
- A publish request records the durable idempotency key, payload hash, and first successful response for one publication.
- The composite primary key `(project_id, user_id, request_id)` scopes retry identity to both the project and submitting user.
- A user has zero or many sessions and project memberships.
- A project membership identifies the user's role for one project.
- Project names and slugs are globally unique.
- API-key names are project-scoped and unique after trimming and case-folding.
- API-key names contain 1-64 ASCII letters, numbers, spaces, hyphens, or underscores.
- API-key secrets are not stored; `key_hash` is the persisted secret representation.
- API-key scope is `release:read` for the MVP.
- A token type has zero or one parent and zero or many child token types.
- A token type classifies zero or many tokens.
- `TOKEN_REFERENCES.referencing_token_id` identifies the source token.
- `TOKEN_REFERENCES.referenced_token_id` identifies the target token.
- `TOKEN_REFERENCES.slot` distinguishes semantic or typography reference slots.
- A component has zero or many document templates.
- An audit event may belong to a user and/or a project. `resource_id` is a polymorphic identifier and is not a foreign key.
- Project creation records a `project.created` audit event for the creating user.

## Indexes

The current migration set creates 37 indexes in the public schema, including indexes for primary keys and unique constraints. This table separates those constraint indexes from the explicit lookup indexes added by migrations.

| Table                | Index                                     | Type                                                                       | Purpose                                              |
| -------------------- | ----------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------- |
| `api_keys`           | `api_keys_pkey`                           | Unique, primary key on `id`                                                | Identify an API key                                  |
| `api_keys`           | `api_keys_identifier_unique`              | Unique on `key_identifier`                                                 | Prevent duplicate API-key identifiers                |
| `api_keys`           | `api_keys_project_normalized_name_unique` | Unique expression on `(project_id, lower(trim(name)))`                     | Enforce project-scoped case-insensitive names        |
| `audit_events`       | `audit_events_pkey`                       | Unique, primary key on `id`                                                | Identify an audit event                              |
| `audit_events`       | `audit_events_project_created_at_idx`     | B-tree on `(project_id, created_at)`                                       | List project audit events in chronological order     |
| `components`         | `components_pkey`                         | Unique, primary key on `id`                                                | Identify a component                                 |
| `components`         | `components_project_and_id_unique`        | Unique on `(project_id, id)`                                               | Support project-scoped composite foreign keys        |
| `components`         | `component_project_and_slug_unique`       | Unique on `(project_id, slug)`                                             | Prevent duplicate slugs within a project             |
| `components`         | `components_project_id_idx`               | B-tree on `project_id`                                                     | List components belonging to a project               |
| `document_templates` | `document_templates_pkey`                 | Unique, primary key on `id`                                                | Identify a document template                         |
| `document_templates` | `document_templates_component_idx`        | B-tree on `component_id`                                                   | List templates belonging to a component              |
| `migration_history`  | `migration_history_pkey`                  | Unique, primary key on `name`                                              | Prevent duplicate migration executions               |
| `project_members`    | `project_members_pkey`                    | Unique, primary key on `(project_id, user_id)`                             | Prevent duplicate memberships                        |
| `project_members`    | `project_members_user_id_idx`             | B-tree on `user_id`                                                        | Find all project memberships for a user              |
| `projects`           | `projects_pkey`                           | Unique, primary key on `id`                                                | Identify a project                                   |
| `projects`           | `projects_name_unique`                    | Unique on `name`                                                           | Prevent duplicate project names                      |
| `projects`           | `projects_slug_unique`                    | Unique on `slug`                                                           | Prevent duplicate project slugs                      |
| `publish_requests`   | `publish_requests_pkey`                   | Unique, primary key on `(project_id, user_id, request_id)`                 | Deduplicate publish retries atomically               |
| `publish_requests`   | `publish_requests_release_id_idx`         | B-tree on `release_id`                                                     | Find the publish request associated with a release   |
| `release_snapshots`  | `release_snapshots_pkey`                  | Unique, primary key on `release_id`                                        | Enforce one snapshot per release                     |
| `releases`           | `releases_pkey`                           | Unique, primary key on `id`                                                | Identify a release                                   |
| `releases`           | `releases_project_id_idx`                 | B-tree on `project_id`                                                     | List releases belonging to a project                 |
| `releases`           | `releases_project_version_unique`         | Unique on `(project_id, version)`                                          | Prevent duplicate versions within a project          |
| `sessions`           | `sessions_pkey`                           | Unique, primary key on `id`                                                | Identify a session                                   |
| `sessions`           | `sessions_expires_at_idx`                 | B-tree on `expires_at`                                                     | Support session expiry cleanup                       |
| `token_references`   | `token_references_pkey`                   | Unique, primary key on `(referencing_token_id, referenced_token_id, slot)` | Prevent duplicate reference rows in the declared key |
| `token_references`   | `referencing_token_and_slot_unique`       | Unique on `(referencing_token_id, slot)`                                   | Enforce at most one target per source token and slot |
| `token_references`   | `token_references_referenced_token_idx`   | B-tree on `referenced_token_id`                                            | Find incoming references to a token                  |
| `token_types`        | `token_types_pkey`                        | Unique, primary key on `id`                                                | Identify a token type                                |
| `token_types`        | `token_types_project_and_id_unique`       | Unique on `(project_id, id)`                                               | Support project-scoped composite foreign keys        |
| `token_types`        | `token_types_project_id_idx`              | B-tree on `project_id`                                                     | List token types belonging to a project              |
| `token_types`        | `token_types_parent_type_idx`             | B-tree on `parent_type_id`                                                 | Traverse token-type parent and child relationships   |
| `tokens`             | `tokens_pkey`                             | Unique, primary key on `id`                                                | Identify a token                                     |
| `tokens`             | `tokens_project_and_id_unique`            | Unique on `(project_id, id)`                                               | Support project-scoped composite foreign keys        |
| `tokens`             | `tokens_project_type_idx`                 | B-tree on `(project_id, token_type_id)`                                    | Filter tokens by project and token type              |
| `users`              | `users_pkey`                              | Unique, primary key on `id`                                                | Identify a user                                      |
| `users`              | `users_email_unique`                      | Unique on `email`                                                          | Prevent duplicate login emails                       |
