# Migration Verification

This document records the latest evidence that the migrations create the expected database schema successfully.

Find relevant reads in:

- [ER model](./er-model.md) for schema structure and rule ownership.
- [published release API contract](./published-release-api.md) for the database snapshot exposed to clients.
- [workbench local development](./workbench-local-development.md) for PostgreSQL and workbench setup.

## Latest verification

- Updated: `2026-12-08`
- Database: `dso_index_check`
- Starting state: empty database
- PostgreSQL: `16.15`
- PostgreSQL client: `18.6`
- Migration directory: `database/migrations`
- Status: passed

Migrations `001_create_base_schema.sql` through
`011_add_project_audit_scope.sql` applied successfully to the empty database.
Migration `011_add_project_audit_scope.sql` adds the `project.created` audit scope.

## Verified result

- 14 domain tables plus `migration_history`, for 15 public tables in total
- 23 foreign-key constraints
- 37 indexes
- 46 database integration tests passed

The suite covers migrations, constraints, repositories, seed data, transactions,
staged writes, publish idempotency, SQL injection resistance, and PostgreSQL
connectivity.

## Reproduction

Create the test database once:

```bash
docker exec dso-postgres createdb -U postgres dso_test
```

Run the database integration suite:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/dso \
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5432/dso_test \
npm --workspace @repo/db test
```

Apply pending migrations without reseeding:

```bash
docker exec dso-postgres dropdb -U postgres --if-exists dso_index_check
docker exec dso-postgres createdb -U postgres dso_index_check

DIRECT_DATABASE_URL=postgres://postgres:postgres@localhost:5432/dso_index_check \
DB_POOL_MAX=10 \
npm run db:migrate
```

`DIRECT_DATABASE_URL` must use a direct migration connection. The Workbench
runtime must continue to use its pooled `DATABASE_URL`.

Verify the complete public-schema index set after migration:

```sql
SELECT
  count(*)
FROM
  pg_indexes
WHERE
  schemaname = 'public';

SELECT
  tablename,
  indexname,
  indexdef
FROM
  pg_indexes
WHERE
  schemaname = 'public'
ORDER BY
  tablename,
  indexname;
```

The verification returned 37 indexes, including primary-key and unique
constraint indexes. The [ER model](./er-model.md#indexes) documents the
table, columns or expression, kind, and purpose of each index.

## Publish idempotency verification

The `009_add_publish_idempotency.sql` migration creates `publish_requests`.
Application integration coverage verifies sequential and concurrent replay,
payload-hash conflict detection, atomic rollback, and stored-response reuse.

Neon Production applied this migration on `2026-11-27`. Runtime DML privileges
for `publish_requests` are present, while runtime schema `CREATE` remains denied.

## API-key name migration verification

The `010_add_api_key_name.sql` migration adds `name` to `api_keys`, backfills
existing keys as `API Key <key_identifier>`, and makes the column `NOT NULL`.

The migration adds 1-64 character and ASCII-format constraints and creates the
`api_keys_project_normalized_name_unique` expression index for
case-insensitive names within a project.

## Scope

This record covers schema creation and database behavior. Release signatures, signing-key identifiers, immutable release publication payloads, application authorization, and runtime database roles are verified outside this record.
