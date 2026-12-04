import type {
  PublishStagedChangesRequest,
  SaveStagedChangesRequest,
  StagedTokenChange,
} from "@repo/contracts/operation";
import {
  CONTRACT_LIMITS,
  validateCollectionSize,
} from "@repo/contracts/validation/limit";
import {
  type ValidationResult,
  collectUnknownFields,
  invalidRequestBody,
  isRecord,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
import { parseTokenChange } from "@repo/contracts/validation/operations/staged-changes/staged-token-change";

const REQUEST_FIELDS = [
  "projectId",
  "changes",
] as const satisfies readonly (keyof SaveStagedChangesRequest)[];

const PUBLISH_REQUEST_FIELDS = ["requestId", ...REQUEST_FIELDS] as const;

export function parseSaveStagedChangesRequest(
  input: unknown,
): ValidationResult<SaveStagedChangesRequest> {
  if (!isRecord(input)) return invalidRequestBody();

  const issues = collectUnknownFields(input, REQUEST_FIELDS);
  const projectIdIssue = validateUuidField(input.projectId, "projectId");
  if (projectIdIssue) issues.push(projectIdIssue);

  const changes: StagedTokenChange[] = [];
  if (!Array.isArray(input.changes)) {
    issues.push({
      field: "changes",
      code: "invalid-type",
      message: "changes must be an array.",
    });
  } else {
    const limitIssue = validateCollectionSize(
      input.changes,
      "changes",
      CONTRACT_LIMITS.collectionItems,
    );
    if (limitIssue) {
      issues.push({ field: "changes", ...limitIssue });
    } else {
      const tokenIds = new Set<string>();
      for (const [index, item] of input.changes.entries()) {
        const change = parseTokenChange(item, `changes[${index}]`);
        if (!change.success) {
          issues.push(...change.issues);
          continue;
        }
        const tokenId = change.value.tokenId.toLowerCase();
        if (tokenIds.has(tokenId)) {
          issues.push({
            field: `changes[${index}].tokenId`,
            code: "invalid-format",
            message: `Duplicate token ID "${change.value.tokenId}".`,
          });
        }
        tokenIds.add(tokenId);
        changes.push(change.value);
      }
    }
  }

  if (issues.length > 0 || typeof input.projectId !== "string") {
    return { success: false, issues };
  }
  return { success: true, value: { projectId: input.projectId, changes } };
}

export function parsePublishStagedChangesRequest(
  input: unknown,
): ValidationResult<PublishStagedChangesRequest> {
  if (!isRecord(input)) return invalidRequestBody();

  const requestIdIssue = validateUuidField(input.requestId, "requestId");
  const parsed = parseSaveStagedChangesRequest({
    projectId: input.projectId,
    changes: input.changes,
  });
  const issues = collectUnknownFields(input, PUBLISH_REQUEST_FIELDS);

  if (requestIdIssue) issues.push(requestIdIssue);
  if (!parsed.success) issues.push(...parsed.issues);

  if (issues.length > 0 || typeof input.requestId !== "string" || !parsed.success) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: { requestId: input.requestId, ...parsed.value },
  };
}
