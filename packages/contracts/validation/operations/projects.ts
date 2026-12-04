import type { CreateProjectRequest } from "@repo/contracts/operation";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import {
  type ValidationResult,
  collectUnknownFields,
  invalidRequestBody,
  isRecord,
  validateLimitedStringField,
} from "@repo/contracts/validation/operations/common";

const CREATE_PROJECT_FIELDS = [
  "name",
] as const satisfies readonly (keyof CreateProjectRequest)[];

export function generateProjectSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "");
}

export function parseCreateProjectRequest(
  input: unknown,
): ValidationResult<CreateProjectRequest> {
  if (!isRecord(input)) {
    return invalidRequestBody();
  }

  const issues = collectUnknownFields(input, CREATE_PROJECT_FIELDS);
  const name = typeof input.name === "string" ? input.name.trim() : input.name;
  const nameIssue = validateLimitedStringField(name, "name", CONTRACT_LIMITS.projectName);

  if (nameIssue) {
    issues.push(nameIssue);
  }

  if (typeof name === "string" && nameIssue === null) {
    const slug = generateProjectSlug(name);

    if (!slug) {
      issues.push({
        field: "name",
        code: "invalid-format",
        message: "Project name must generate a valid slug.",
      });
    } else if (slug.length > CONTRACT_LIMITS.projectSlug) {
      issues.push({
        field: "slug",
        code: "too-long",
        message: `slug cannot exceed ${CONTRACT_LIMITS.projectSlug} characters.`,
      });
    }
  }

  if (issues.length > 0) {
    return { success: false, issues };
  }

  return {
    success: true,
    value: {
      name: name as string,
    },
  };
}
