import {
  ApiKeyNameConflictError,
  ProjectAccessDeniedError,
  ResourceNotFoundError,
} from "@repo/application/errors";
import { formatApiKeyCredential } from "@repo/application/security/api-key-credentials";
import {
  generateKeyIdentifier,
  generateOpaqueApiKeySecret,
  hashApiKey,
} from "@repo/application/security/api-keys";
import {
  requiredProjectRole,
  requireProjectAccess,
} from "@repo/application/services/authorization";
import { AuthorizationContext } from "@repo/application/types";
import type {
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  ListApiKeysRequest,
  ListApiKeysResponse,
  RevokeApiKeyRequest,
} from "@repo/contracts/operation";
import { ApiKey } from "@repo/contracts/type";
import {
  findApiKeysByProject,
  insertApiKey,
  revokeStoredApiKey,
} from "@repo/db/repositories/api-keys";
import { insertAuditEvent } from "@repo/db/repositories/audit-events";
import { withTransaction } from "@repo/db/transaction";
import { Pool } from "pg";

const API_KEY_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;

export async function createApiKey(
  database: Pool,
  context: AuthorizationContext,
  request: CreateApiKeyRequest,
): Promise<CreateApiKeyResponse> {
  const membership = await requireProjectAccess(
    database,
    context.userId,
    request.projectId,
  );

  if (!membership) {
    throw new ProjectAccessDeniedError();
  }

  requiredProjectRole(membership, request.projectId, "admin");

  return withTransaction(database, async (client) => {
    const secret = generateOpaqueApiKeySecret();
    const keyIdentifier = generateKeyIdentifier();
    const keyHash = hashApiKey(secret);
    const createdAt = new Date();

    const apiKey = await insertApiKey(client, {
      id: crypto.randomUUID(),
      projectId: request.projectId,
      name: request.name,
      keyIdentifier,
      keyHash,
      scope: "release:read",
      createdAt: createdAt.toISOString(),
      expiresAt: new Date(createdAt.getTime() + API_KEY_LIFETIME_MS).toISOString(),
      revokedAt: null,
    });

    if (!apiKey) {
      throw new ApiKeyNameConflictError();
    }

    await insertAuditEvent(client, {
      id: crypto.randomUUID(),
      userId: context.userId,
      projectId: request.projectId,
      action: "api_key.created",
      resourceType: "api_key",
      resourceId: apiKey.id,
      createdAt: new Date().toISOString(),
    });

    return {
      apiKey: {
        id: apiKey.id,
        projectId: apiKey.projectId,
        name: apiKey.name,
        keyIdentifier: apiKey.keyIdentifier,
        scope: apiKey.scope,
        expiresAt: apiKey.expiresAt,
      },
      credential: formatApiKeyCredential(keyIdentifier, secret),
    };
  });
}

export async function revokeApiKey(
  database: Pool,
  context: AuthorizationContext,
  request: RevokeApiKeyRequest,
): Promise<ApiKey> {
  const membership = await requireProjectAccess(
    database,
    context.userId,
    request.projectId,
  );

  if (!membership) {
    throw new ProjectAccessDeniedError();
  }

  requiredProjectRole(membership, request.projectId, "admin");

  return withTransaction(database, async (client) => {
    const revoked = await revokeStoredApiKey(
      client,
      request.apiKeyId,
      request.projectId,
      new Date().toISOString(),
    );

    if (!revoked) {
      throw new ResourceNotFoundError();
    }

    await insertAuditEvent(client, {
      id: crypto.randomUUID(),
      userId: context.userId,
      projectId: request.projectId,
      action: "api_key.revoked",
      resourceType: "api_key",
      resourceId: revoked.id,
      createdAt: new Date().toISOString(),
    });

    return revoked;
  });
}

export async function listApiKeys(
  database: Pool,
  context: AuthorizationContext,
  request: ListApiKeysRequest,
): Promise<ListApiKeysResponse> {
  const membership = await requireProjectAccess(
    database,
    context.userId,
    request.projectId,
  );

  requiredProjectRole(membership, request.projectId, "admin");

  return {
    ok: true,
    apiKeys: await findApiKeysByProject(database, request.projectId),
  };
}
