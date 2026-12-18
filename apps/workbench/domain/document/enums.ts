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

export type TokenKind = (typeof TOKEN_KINDS)[number];
export type TokenCategory = (typeof TOKEN_CATEGORIES)[number];
export type TokenReferenceSlot = (typeof TOKEN_REFERENCE_SLOTS)[number];

export function isSupportedTokenKind(value: unknown): value is TokenKind {
  return (
    typeof value === "string" &&
    TOKEN_KINDS.includes(value as TokenKind)
  );
}

export function isCategory(value: unknown): value is TokenCategory {
  return (
    typeof value === "string" &&
    TOKEN_CATEGORIES.includes(value as TokenCategory)
  );
}

export function isSupportedTokenReferenceSlot(
  value: unknown,
): value is TokenReferenceSlot {
  return (
    typeof value === "string" &&
    TOKEN_REFERENCE_SLOTS.includes(value as TokenReferenceSlot)
  );
}
