import type { StagedTokenChange } from "@repo/contracts/operation";
import {
  type ValidationResult,
  invalidObject,
  isRecord,
} from "@repo/contracts/validation/operations/common";
import { parseCreateTokenChange } from "@repo/contracts/validation/operations/staged-changes/staged-change-create";
import { parseDeleteTokenChange } from "@repo/contracts/validation/operations/staged-changes/staged-change-delete";
import { parseUpdateTokenChange } from "@repo/contracts/validation/operations/staged-changes/staged-change-update";

export function parseTokenChange(
  input: unknown,
  path: string,
): ValidationResult<StagedTokenChange> {
  if (!isRecord(input)) return invalidObject(path);

  switch (input.operation) {
    case "create":
      return parseCreateTokenChange(input, path);

    case "update":
      return parseUpdateTokenChange(input, path);

    case "delete":
      return parseDeleteTokenChange(input, path);

    default:
      return {
        success: false,
        issues: [
          {
            field: `${path}.operation`,
            code: "unsupported-value",
            message: `${path}.operation must be one of: create, update, delete.`,
          },
        ],
      };
  }
}
