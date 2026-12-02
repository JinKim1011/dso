import type { DeleteStagedTokenChange } from "@repo/contracts/operation";
import {
  type ValidationResult,
  collectUnknownFields,
  invalidObject,
  isRecord,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
import {
  parseName,
  parseReferences,
  parseTokenValue,
} from "@repo/contracts/validation/operations/staged-changes/staged-change-fields";

const DELETE_TOKEN_CHANGE_FIELDS = [
  "operation",
  "tokenId",
  "name",
  "value",
  "references",
] as const;

export function parseDeleteTokenChange(
  input: unknown,
  path: string,
): ValidationResult<DeleteStagedTokenChange> {
  if (!isRecord(input)) return invalidObject(path);

  const issues = collectUnknownFields(input, DELETE_TOKEN_CHANGE_FIELDS, path);
  const idIssue = validateUuidField(input.tokenId, `${path}.tokenId`);
  if (idIssue) issues.push(idIssue);

  const name = parseName(input.name, `${path}.name`);
  if (!name.success) issues.push(...name.issues);

  const value = parseTokenValue(input.value, `${path}.value`);
  if (!value.success) issues.push(...value.issues);

  const references = parseReferences(input.references, `${path}.references`, "delete");
  if (!references.success) issues.push(...references.issues);

  if (
    issues.length > 0 ||
    typeof input.tokenId !== "string" ||
    !name.success ||
    !value.success ||
    !references.success
  ) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      operation: "delete",
      tokenId: input.tokenId,
      name: name.value,
      value: value.value,
      references: references.value,
    },
  };
}
