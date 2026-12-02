import type { UpdateStagedTokenChange } from "@repo/contracts/operation";
import {
  type ValidationResult,
  collectUnknownFields,
  invalidObject,
  isRecord,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
import {
  parseChangePair,
  parseName,
  parseReferences,
  parseTokenValue,
} from "@repo/contracts/validation/operations/staged-changes/staged-change-fields";

const UPDATE_TOKEN_CHANGE_FIELDS = [
  "operation",
  "tokenId",
  "name",
  "value",
  "references",
] as const;

export function parseUpdateTokenChange(
  input: unknown,
  path: string,
): ValidationResult<UpdateStagedTokenChange> {
  if (!isRecord(input)) return invalidObject(path);

  const issues = collectUnknownFields(input, UPDATE_TOKEN_CHANGE_FIELDS, path);
  const idIssue = validateUuidField(input.tokenId, `${path}.tokenId`);
  if (idIssue) issues.push(idIssue);

  const name =
    "name" in input ? parseChangePair(input.name, `${path}.name`, parseName) : undefined;
  const value =
    "value" in input
      ? parseChangePair(input.value, `${path}.value`, parseTokenValue)
      : undefined;
  if (name && !name.success) issues.push(...name.issues);
  if (value && !value.success) issues.push(...value.issues);

  const references = parseReferences(input.references, `${path}.references`, "update");
  if (!references.success) issues.push(...references.issues);

  if (issues.length > 0 || typeof input.tokenId !== "string" || !references.success) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      operation: "update",
      tokenId: input.tokenId,
      ...(name?.success && { name: name.value }),
      ...(value?.success && { value: value.value }),
      references: references.value,
    },
  };
}
