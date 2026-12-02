import type { ReferenceChange, StagedTokenChange } from "@repo/contracts/operation";
import type { TokenValue } from "@repo/contracts/type";
import {
  CONTRACT_LIMITS,
  validateCollectionSize,
} from "@repo/contracts/validation/limit";
import {
  type ValidationIssue,
  type ValidationResult,
  collectUnknownFields,
  invalidObject,
  isRecord,
  validateLimitedStringField,
  validateUuidField,
} from "@repo/contracts/validation/operations/common";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";
import { validateTokenValue } from "@repo/contracts/validation/token-value";

const REFERENCE_CHANGE_FIELDS = ["slot", "beforeTokenId", "afterTokenId"] as const;

const CHANGE_PAIR_FIELDS = ["before", "after"] as const;

export function parseName(input: unknown, path: string): ValidationResult<string> {
  const issue = validateLimitedStringField(input, path, CONTRACT_LIMITS.tokenName);
  if (issue) return { success: false, issues: [issue] };

  if (typeof input !== "string") {
    throw new Error("Name validation accepted a non-string value.");
  }

  return { success: true, value: input };
}

export function parseTokenValue(
  input: unknown,
  path: string,
): ValidationResult<TokenValue> {
  const issues = validateTokenValue(input).map((issue) => ({
    ...issue,
    field: `${path}${issue.field.slice("value".length)}`,
  }));

  if (issues.length > 0) return { success: false, issues };

  return { success: true, value: input as TokenValue };
}

export function parseChangePair<T>(
  input: unknown,
  path: string,
  parseValue: (value: unknown, path: string) => ValidationResult<T>,
): ValidationResult<{ before: T; after: T }> {
  if (!isRecord(input)) return invalidObject(path);

  const issues = collectUnknownFields(input, CHANGE_PAIR_FIELDS, path);

  const before = parseValue(input.before, `${path}.before`);
  const after = parseValue(input.after, `${path}.after`);
  if (!before.success) issues.push(...before.issues);
  if (!after.success) issues.push(...after.issues);

  if (issues.length > 0 || !before.success || !after.success) {
    return { success: false, issues };
  }

  return { success: true, value: { before: before.value, after: after.value } };
}

export function parseReference(
  input: unknown,
  path: string,
): ValidationResult<ReferenceChange> {
  if (!isRecord(input)) return invalidObject(path);

  const issues = collectUnknownFields(input, REFERENCE_CHANGE_FIELDS, path);

  const slot = tokenReferenceSlots.find((candidate) => candidate === input.slot);
  if (!slot) {
    issues.push({
      field: `${path}.slot`,
      code: "unsupported-value",
      message: `${path}.slot must be one of: ${tokenReferenceSlots.join(", ")}.`,
    });
  }

  for (const field of ["beforeTokenId", "afterTokenId"] as const) {
    if (input[field] !== null) {
      const issue = validateUuidField(input[field], `${path}.${field}`);
      if (issue) issues.push(issue);
    }
  }

  if (issues.length > 0 || !slot) return { success: false, issues };

  return {
    success: true,
    value: {
      slot,
      beforeTokenId: input.beforeTokenId as string | null,
      afterTokenId: input.afterTokenId as string | null,
    },
  };
}

export function parseReferences(
  input: unknown,
  path: string,
  operation: StagedTokenChange["operation"],
): ValidationResult<ReferenceChange[]> {
  if (!Array.isArray(input)) {
    return {
      success: false,
      issues: [
        { field: path, code: "invalid-type", message: `${path} must be an array.` },
      ],
    };
  }

  const limitIssue = validateCollectionSize(input, path, tokenReferenceSlots.length);
  if (limitIssue) return { success: false, issues: [{ field: path, ...limitIssue }] };

  const issues: ValidationIssue[] = [];
  const references: ReferenceChange[] = [];
  const slots = new Set<string>();

  for (const [index, item] of input.entries()) {
    const reference = parseReference(item, `${path}[${index}]`);
    if (!reference.success) {
      issues.push(...reference.issues);
      continue;
    }

    if (slots.has(reference.value.slot)) {
      issues.push({
        field: `${path}[${index}].slot`,
        code: "invalid-format",
        message: `Duplicate reference slot "${reference.value.slot}".`,
      });
    }

    if (
      operation === "create" &&
      (reference.value.beforeTokenId !== null || reference.value.afterTokenId === null)
    ) {
      issues.push({
        field: path,
        code: "invalid-format",
        message:
          "Create references require a null beforeTokenId and assigned afterTokenId.",
      });
    }

    if (
      operation === "delete" &&
      (reference.value.beforeTokenId === null || reference.value.afterTokenId !== null)
    ) {
      issues.push({
        field: path,
        code: "invalid-format",
        message:
          "Delete references require an assigned beforeTokenId and null afterTokenId.",
      });
    }

    slots.add(reference.value.slot);

    references.push(reference.value);
  }
  if (issues.length > 0) return { success: false, issues };

  return { success: true, value: references };
}
