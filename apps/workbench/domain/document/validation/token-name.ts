import type { DocumentIndex } from "@/domain/document/index";
import {
  deriveTokenCssVariable,
} from "@/domain/document/css-variable";
import { DocumentValidationError } from "@/domain/document/validation/errors";

export const CANONICAL_TOKEN_NAME_PATTERN =
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function validateTokenName(value: string): string | null {
  return CANONICAL_TOKEN_NAME_PATTERN.test(value)
    ? null
    : "Use lowercase letters, numbers, and single hyphens.";
}

export function validateTokenNameChange(
  index: DocumentIndex,
  tokenId: string,
  nextName: string,
): void {
  const token = index.tokenById.get(tokenId);
  if (!token) {
    throw new DocumentValidationError(
      "missing-token",
      `Token "${tokenId}" could not be found.`,
      { tokenId },
    );
  }

  if (nextName === token.name) return;

  const formatError = validateTokenName(nextName);
  if (formatError) {
    throw new DocumentValidationError(
      "invalid-token-name",
      formatError,
      { tokenId },
    );
  }

  const tokenType = index.tokenTypeById.get(token.tokenTypeId);
  if (!tokenType) {
    throw new DocumentValidationError(
      "missing-token-type",
      `Token "${tokenId}" references an unknown token type.`,
      { tokenId, tokenTypeId: token.tokenTypeId },
    );
  }

  const nextCssVar = deriveTokenCssVariable(
    { ...token, name: nextName },
    tokenType,
    index.tokenTypeById,
  );
  if (nextCssVar === null) return;

  for (const [otherTokenId, otherToken] of index.tokenById) {
    if (otherTokenId === tokenId) continue;

    const otherType = index.tokenTypeById.get(otherToken.tokenTypeId);
    if (!otherType) continue;

    const otherCssVar = deriveTokenCssVariable(
      otherToken,
      otherType,
      index.tokenTypeById,
    );
    if (otherCssVar === nextCssVar) {
      throw new DocumentValidationError(
        "duplicate-css-var",
        `The name "${nextName}" produces a duplicate CSS variable name "${nextCssVar}".`,
        { tokenId, targetTokenId: otherTokenId },
      );
    }
  }
}
