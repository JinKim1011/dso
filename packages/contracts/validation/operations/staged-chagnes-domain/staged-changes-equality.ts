import type { Token, TokenReference, TokenValue } from "@repo/contracts/type";
import { sameReference } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-references";

export function sameValue(left: TokenValue, right: TokenValue): boolean {
  if (left.kind !== right.kind) return false;

  switch (left.kind) {
    case "single":
      return right.kind === "single" && left.value === right.value;
    case "modes":
      return right.kind === "modes";
    case "typography":
      return right.kind === "typography";
    case "unresolved":
      return right.kind === "unresolved";
  }
}

export function sameToken(left: Token, right: Token): boolean {
  return (
    left.id === right.id &&
    left.projectId === right.projectId &&
    left.tokenTypeId === right.tokenTypeId &&
    left.name === right.name &&
    left.cssVar === right.cssVar &&
    sameValue(left.value, right.value)
  );
}

export function isNoOp(
  finalTokens: readonly Token[],
  finalReferences: readonly TokenReference[],
  originalTokens: readonly Token[],
  originalReferences: readonly TokenReference[],
  tokenById: Map<string, Token>,
): boolean {
  const tokensUnchanged =
    finalTokens.length === originalTokens.length &&
    finalTokens.every((token) => {
      const original = tokenById.get(token.id.toLowerCase());
      return original !== undefined && sameToken(original, token);
    });

  const referencesUnchanged =
    finalReferences.length === originalReferences.length &&
    finalReferences.every((reference) =>
      originalReferences.some((original) => sameReference(original, reference)),
    );

  return tokensUnchanged && referencesUnchanged;
}
