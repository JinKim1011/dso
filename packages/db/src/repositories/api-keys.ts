import type { ApiKey } from "@repo/contracts/type";
import type { ApiKeyListItem } from "@repo/contracts/operation";
import type { ApiKeyScope } from "@repo/contracts/validation/enum";
import type { Pool, PoolClient, QueryResultRow } from "pg";

type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

type ApiKeyRow = QueryResultRow & {
  id: string;
  project_id: string;
  name: string;
  key_identifier: string;
  key_hash: string;
  scope: ApiKeyScope;
  created_at: Date;
  expires_at: Date;
  revoked_at: Date | null;
};

type ApiKeyListRow = Omit<ApiKeyRow, "key_hash">;

function mapApiKeyRow(row: ApiKeyRow): ApiKey {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    keyIdentifier: row.key_identifier,
    keyHash: row.key_hash,
    scope: row.scope,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    revokedAt: row.revoked_at?.toISOString() ?? null,
  };
}

function mapApiKeyListRow(row: ApiKeyListRow): ApiKeyListItem {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    keyIdentifier: row.key_identifier,
    scope: row.scope,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    revokedAt: row.revoked_at?.toISOString() ?? null,
  };
}

export async function insertApiKey(
  database: Queryable,
  apiKey: ApiKey,
): Promise<ApiKey | null> {
  const result = await database.query<ApiKeyRow>(
    `
      INSERT INTO api_keys (id, project_id, name, key_identifier, key_hash, scope, created_at, expires_at, revoked_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (project_id, lower(trim(name))) DO NOTHING
      RETURNING id, project_id, name, key_identifier, key_hash, scope, created_at, expires_at, revoked_at
    `,
    [
      apiKey.id,
      apiKey.projectId,
      apiKey.name,
      apiKey.keyIdentifier,
      apiKey.keyHash,
      apiKey.scope,
      apiKey.createdAt,
      apiKey.expiresAt,
      apiKey.revokedAt,
    ],
  );

  const row = result.rows[0];

  return row ? mapApiKeyRow(row) : null;
}

export async function findActiveApiKeyByIdentifier(
  database: Queryable,
  keyIdentifier: string,
): Promise<ApiKey | null> {
  const result = await database.query<ApiKeyRow>(
    `
      SELECT id, project_id, name, key_identifier, key_hash, scope,
             created_at, expires_at, revoked_at
      FROM api_keys
      WHERE key_identifier = $1
        AND revoked_at IS NULL
        AND expires_at > NOW()
    `,
    [keyIdentifier],
  );

  const row = result.rows[0];

  return row ? mapApiKeyRow(row) : null;
}

export async function findApiKeyById(
  database: Queryable,
  apiKeyId: string,
): Promise<ApiKey | null> {
  const result = await database.query<ApiKeyRow>(
    `
      SELECT id, project_id, name, key_identifier, key_hash, scope, created_at, expires_at, revoked_at
      FROM api_keys
      WHERE id = $1
    `,
    [apiKeyId],
  );

  const row = result.rows[0];

  return row ? mapApiKeyRow(row) : null;
}

export async function findApiKeysByProject(
  database: Queryable,
  projectId: string,
): Promise<ApiKeyListItem[]> {
  const result = await database.query<ApiKeyListRow>(
    `
      SELECT id, project_id, name, key_identifier, scope, created_at, expires_at, revoked_at
      FROM api_keys
      WHERE project_id = $1
      ORDER BY created_at DESC, id ASC
    `,
    [projectId],
  );

  return result.rows.map(mapApiKeyListRow);
}

export async function revokeStoredApiKey(
  database: Queryable,
  apiKeyId: string,
  projectId: string,
  revokedAt: string,
): Promise<ApiKey | null> {
  const result = await database.query<ApiKeyRow>(
    `
      UPDATE api_keys
      SET revoked_at = $1
      WHERE id = $2
        AND project_id = $3
        AND revoked_at IS NULL
      RETURNING id, project_id, name, key_identifier, key_hash, scope, created_at, expires_at, revoked_at
    `,
    [revokedAt, apiKeyId, projectId],
  );

  const row = result.rows[0];

  return row ? mapApiKeyRow(row) : null;
}
