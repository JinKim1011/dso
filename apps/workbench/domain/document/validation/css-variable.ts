import type { DocumentIndex } from "@/domain/document/index";
import {
  CSS_CUSTOM_PROPERTY_PATTERN,
  deriveTokenCssVariable,
} from "@/domain/document/css-variable";
import { DocumentValidationError } from "@/domain/document/validation/errors";

export function validateDerivedCssVariables(
  index: DocumentIndex,
): void {
  const tokenIdsByCssVariable = new Map<string, string[]>();

  for (const token of index.tokenById.values()) {
    const tokenType = index.tokenTypeById.get(token.tokenTypeId);
    if (!tokenType) continue;

    const cssVar = deriveTokenCssVariable(
      token,
      tokenType,
      index.tokenTypeById,
    );

    if (cssVar === null) continue;

    if (!CSS_CUSTOM_PROPERTY_PATTERN.test(cssVar)) {
      throw new DocumentValidationError(
        "invalid-css-var",
        `Token "${token.id}" produces an unsafe CSS custom property name.`,
        { tokenId: token.id },
      );
    }

    const tokenIds = tokenIdsByCssVariable.get(cssVar) ?? [];
    tokenIds.push(token.id);
    tokenIdsByCssVariable.set(cssVar, tokenIds);
  }

  for (const [cssVar, tokenIds] of tokenIdsByCssVariable) {
    if (tokenIds.length > 1) {
      throw new DocumentValidationError(
        "duplicate-css-var",
        `Tokens "${tokenIds[0]}" and "${tokenIds[1]}" produce the same CSS variable name "${cssVar}".`,
        { tokenId: tokenIds[1], targetTokenId: cssVar },
      );
    }
  }
}
