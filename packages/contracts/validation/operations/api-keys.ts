import type {
  CreateApiKeyRequest,
  ListApiKeysRequest,
  RevokeApiKeyRequest,
} from "@repo/contracts/operation";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import {
  type ValidationResult,
  collectUnknownFields,
  invalidRequestBody,
  isRecord,
  validateLimitedStringField,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
const CREATE_API_KEY_FIELDS = [
  "projectId",
  "name",
] as const satisfies readonly (keyof CreateApiKeyRequest)[];
const API_KEY_NAME_PATTERN = /^[A-Za-z0-9 _-]+$/;
const LIST_API_KEYS_FIELDS = [
  "projectId",
] as const satisfies readonly (keyof ListApiKeysRequest)[];

const REVOKE_API_KEY_FIELDS = [
  "projectId",
  "apiKeyId",
] as const satisfies readonly (keyof RevokeApiKeyRequest)[];

const REVOKE_API_KEY_BODY_FIELDS = [
  "projectId",
] as const satisfies readonly (keyof RevokeApiKeyRequest)[];

export function parseCreateApiKeyRequest(
  input: unknown,
): ValidationResult<CreateApiKeyRequest> {
  if (!isRecord(input)) {
    return invalidRequestBody();
  }

  const issues = collectUnknownFields(input, CREATE_API_KEY_FIELDS);

  const projectIssue = validateUuidField(input.projectId, "projectId");

  if (projectIssue) {
    issues.push(projectIssue);
  }

  const name = typeof input.name === "string" ? input.name.trim() : input.name;
  const nameIssue = validateLimitedStringField(name, "name", CONTRACT_LIMITS.apiKeyName);

  if (nameIssue) {
    issues.push(nameIssue);
  } else if (typeof name === "string" && !API_KEY_NAME_PATTERN.test(name)) {
    issues.push({
      field: "name",
      code: "invalid-format",
      message:
        "name may contain only letters, numbers, spaces, hyphens, and underscores.",
    });
  }

  if (issues.length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      projectId: input.projectId as string,
      name: name as string,
    },
  };
}

export function parseRevokeApiKeyRequest(
  input: unknown,
): ValidationResult<RevokeApiKeyRequest> {
  if (!isRecord(input)) {
    return invalidRequestBody();
  }

  const issues = collectUnknownFields(input, REVOKE_API_KEY_FIELDS);
  for (const field of ["projectId", "apiKeyId"] as const) {
    const issue = validateUuidField(input[field], field);
    if (issue) {
      issues.push(issue);
    }
  }

  if (issues.length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      projectId: input.projectId as string,
      apiKeyId: input.apiKeyId as string,
    },
  };
}

export function parseListApiKeysRequest(
  input: unknown,
): ValidationResult<ListApiKeysRequest> {
  if (!isRecord(input)) {
    return invalidRequestBody();
  }

  const issues = collectUnknownFields(input, LIST_API_KEYS_FIELDS);
  const projectIssue = validateUuidField(input.projectId, "projectId");

  if (projectIssue) {
    issues.push(projectIssue);
  }

  if (issues.length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: { projectId: input.projectId as string },
  };
}

export function parseRevokeApiKeyBody(
  input: unknown,
): ValidationResult<Pick<RevokeApiKeyRequest, "projectId">> {
  if (!isRecord(input)) {
    return invalidRequestBody();
  }

  const issues = collectUnknownFields(input, REVOKE_API_KEY_BODY_FIELDS);
  const projectIssue = validateUuidField(input.projectId, "projectId");

  if (projectIssue) {
    issues.push(projectIssue);
  }

  if (issues.length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      projectId: input.projectId as string,
    },
  };
}
