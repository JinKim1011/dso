export const PROJECT_MEMBER_ROLES = ["editor", "publisher", "admin"] as const;
export const API_KEY_SCOPES = ["release:read"] as const;
export const RELEASE_STATUSES = ["draft", "published"] as const;
export const TOKEN_KINDS = ["primitive", "semantic"] as const;
export const TOKEN_CATEGORIES = [
  "color",
  "typography",
  "spacing",
  "radius",
  "shadow",
  "motion",
] as const;
export const TOKEN_REFERENCE_SLOTS = [
  "value",
  "light",
  "dark",
  "fontSize",
  "fontWeight",
  "lineHeight",
] as const;

export type ProjectMemberRole = (typeof PROJECT_MEMBER_ROLES)[number];
export type ApiKeyScope = (typeof API_KEY_SCOPES)[number];
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number];
export type TokenKind = (typeof TOKEN_KINDS)[number];
export type TokenCategory = (typeof TOKEN_CATEGORIES)[number];
export type TokenReferenceSlot = (typeof TOKEN_REFERENCE_SLOTS)[number];

export function isSupportedProjectMemberRole(value: unknown): value is ProjectMemberRole {
  return (
    typeof value === "string" && PROJECT_MEMBER_ROLES.includes(value as ProjectMemberRole)
  );
}
export function isSupportedApiKeyScope(value: unknown): value is ApiKeyScope {
  return typeof value === "string" && API_KEY_SCOPES.includes(value as ApiKeyScope);
}
export function isSupportedReleaseStatus(value: unknown): value is ReleaseStatus {
  return typeof value === "string" && RELEASE_STATUSES.includes(value as ReleaseStatus);
}
export function isSupportedTokenKind(value: unknown): value is TokenKind {
  return typeof value === "string" && TOKEN_KINDS.includes(value as TokenKind);
}
export function isCategory(value: unknown): value is TokenCategory {
  return typeof value === "string" && TOKEN_CATEGORIES.includes(value as TokenCategory);
}
export function isSupportedTokenReferenceSlot(
  value: unknown,
): value is TokenReferenceSlot {
  return (
    typeof value === "string" &&
    TOKEN_REFERENCE_SLOTS.includes(value as TokenReferenceSlot)
  );
}
