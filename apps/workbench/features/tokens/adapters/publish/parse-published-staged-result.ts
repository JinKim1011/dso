import { validatePublishedStagedResult } from "@/features/tokens/model/staged/publish/staged-published-result-validation";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type {
  PublishedStagedResultPayload,
  SavedRows,
} from "@/features/tokens/model/staged/publish/staged-published-result-validation";
import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { Token, TokenReference } from "@repo/contracts/type";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import {
  isRecord,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
import { validateTimestamp } from "@repo/contracts/validation/timestamp";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";
import { validateTokenValue } from "@repo/contracts/validation/token-value";

function isToken(value: unknown): value is Token {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.projectId === "string" &&
    typeof value.tokenTypeId === "string" &&
    typeof value.name === "string" &&
    (typeof value.cssVar === "string" || value.cssVar === null) &&
    validateTokenValue(value.value).length === 0
  );
}

function isReference(value: unknown): value is TokenReference {
  return (
    isRecord(value) &&
    typeof value.projectId === "string" &&
    typeof value.referencingTokenId === "string" &&
    typeof value.referencedTokenId === "string" &&
    tokenReferenceSlots.some((slot) => slot === value.slot)
  );
}

function isPublishedReleaseForProject(value: unknown, projectId: string): boolean {
  return (
    isRecord(value) &&
    validateUuidField(value.id, "release.id") === null &&
    typeof value.projectId === "string" &&
    value.projectId.toLowerCase() === projectId.toLowerCase() &&
    typeof value.version === "string" &&
    /^[1-9][0-9]*$/.test(value.version) &&
    value.version.length <= CONTRACT_LIMITS.releaseVersion &&
    value.status === "published" &&
    typeof value.createdAt === "string" &&
    typeof value.publishedAt === "string" &&
    validateTimestamp(value.createdAt, "release.createdAt") === null &&
    validateTimestamp(value.publishedAt, "release.publishedAt") === null &&
    Date.parse(value.publishedAt) >= Date.parse(value.createdAt)
  );
}

export function isPublishedStagedResultPayload(
  input: unknown,
  request: SaveStagedChangesRequest,
): input is PublishedStagedResultPayload {
  return (
    isRecord(input) &&
    input.ok === true &&
    isPublishedReleaseForProject(input.release, request.projectId) &&
    Array.isArray(input.tokens) &&
    input.tokens.every(isToken) &&
    Array.isArray(input.deletedTokenIds) &&
    input.deletedTokenIds.every(
      (tokenId) =>
        typeof tokenId === "string" &&
        validateUuidField(tokenId, "deletedTokenIds") === null,
    ) &&
    Array.isArray(input.references) &&
    input.references.every(isReference)
  );
}

export function parsePublishedStagedResult(
  input: unknown,
  request: SaveStagedChangesRequest,
  base: TokenGraphViewModel,
): SavedRows {
  if (!isPublishedStagedResultPayload(input, request)) {
    throw new Error("Invalid publication response.");
  }

  validatePublishedStagedResult(input, request, base);

  return {
    tokens: input.tokens,
    deletedTokenIds: input.deletedTokenIds,
    references: input.references,
  };
}
