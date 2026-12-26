export const CANONICAL_TOKEN_NAME_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function validateTokenName(value: string): string | null {
  return CANONICAL_TOKEN_NAME_PATTERN.test(value)
    ? null
    : "Use lowercase letters, numbers, and single hyphens.";
}
