import {
  DomainValidationError,
  ProjectNameConflictError,
  ProjectSlugConflictError,
} from "@repo/application/errors";
import type { AuthorizationContext } from "@repo/application/types";
import type {
  CreateProjectRequest,
  CreateProjectResponse,
} from "@repo/contracts/operation";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import { generateProjectSlug } from "@repo/contracts/validation/operations/projects";
import { insertAuditEvent } from "@repo/db/repositories/audit-events";
import { insertProjectMember } from "@repo/db/repositories/memberships";
import {
  findProjectByName,
  findProjectBySlug,
  insertProject,
} from "@repo/db/repositories/projects";
import { insertTokenType } from "@repo/db/repositories/token-types";
import { withTransaction } from "@repo/db/transaction";
import { cloneEmptyProjectTokenTypes } from "@repo/seed-data/empty";
import type { Pool } from "pg";

function postgresErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }

  return typeof error.code === "string" ? error.code : undefined;
}

function postgresConstraint(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("constraint" in error)) {
    return undefined;
  }

  return typeof error.constraint === "string" ? error.constraint : undefined;
}

export async function createProject(
  database: Pool,
  context: AuthorizationContext,
  request: CreateProjectRequest,
): Promise<CreateProjectResponse> {
  const name = request.name.trim();
  const slug = generateProjectSlug(name);

  if (!slug) {
    throw new DomainValidationError([
      {
        code: "invalid-format",
        message: "Project name must generate a valid slug.",
      },
    ]);
  }

  if (slug.length > CONTRACT_LIMITS.projectSlug) {
    throw new DomainValidationError([
      {
        code: "too-long",
        message: `slug cannot exceed ${CONTRACT_LIMITS.projectSlug} characters.`,
      },
    ]);
  }

  if (await findProjectByName(database, name)) {
    throw new ProjectNameConflictError();
  }

  if (await findProjectBySlug(database, slug)) {
    throw new ProjectSlugConflictError();
  }

  try {
    return await withTransaction(database, async (client) => {
      const createdAt = new Date().toISOString();
      const project = await insertProject(client, {
        id: crypto.randomUUID(),
        name,
        slug,
        createdAt,
      });

      await insertProjectMember(client, {
        projectId: project.id,
        userId: context.userId,
        role: "admin",
        createdAt,
      });

      for (const tokenType of cloneEmptyProjectTokenTypes(project.id)) {
        await insertTokenType(client, tokenType);
      }

      await insertAuditEvent(client, {
        id: crypto.randomUUID(),
        userId: context.userId,
        projectId: project.id,
        action: "project.created",
        resourceType: "project",
        resourceId: project.id,
        createdAt,
      });

      return { project };
    });
  } catch (error) {
    if (postgresErrorCode(error) === "23505") {
      const constraint = postgresConstraint(error);
      if (constraint === "projects_name_unique") {
        throw new ProjectNameConflictError();
      }
      if (constraint === "projects_slug_unique") {
        throw new ProjectSlugConflictError();
      }
    }

    throw error;
  }
}
