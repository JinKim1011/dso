import { DocumentValidationError } from "@/domain/document/validation/errors";
import type { Document } from "@/domain/document/types";
import type { DocumentIndex } from "@/domain/document/index";

export function containsCssVariable(value: string): boolean {
  return /\bvar\s*\(/iu.test(value);
}

export function validatePrimitiveValue(
  tokenId: string,
  value: string,
): void {
  const unsafe =
    value.length === 0 ||
    value.trim() !== value ||
    /[\u0000-\u001f\u007f]/u.test(value) ||
    /[;{}\[\]\\]/u.test(value) ||
    /\/\*|\*\//u.test(value) ||
    /@import\b/iu.test(value) ||
    /\b(?:url|var)\s*\(/iu.test(value);

  if (unsafe) {
    throw new DocumentValidationError(
      "invalid-primitive-value",
      `Primitive token "${tokenId}" has an invalid CSS value.`,
      { tokenId },
    );
  }

  let parentheses = 0;
  for (const character of value) {
    if (character === "(") parentheses += 1;
    if (character === ")") parentheses -= 1;
    if (parentheses < 0) {
      throw new DocumentValidationError(
        "invalid-primitive-value",
        `Primitive token "${tokenId}" has an invalid CSS value.`,
        { tokenId },
      );
    }
  }

  if (parentheses !== 0) {
    throw new DocumentValidationError(
      "invalid-primitive-value",
      `Primitive token "${tokenId}" has an invalid CSS value.`,
      { tokenId },
    );
  }
}

export function validatePrimitiveValues(
  document: Document,
  index: DocumentIndex,
): void {
  for (const token of document.tokens) {
    const tokenType = index.tokenTypeById.get(token.tokenTypeId);
    if (!tokenType) {
      throw new DocumentValidationError(
        "missing-token-type",
        `Token "${token.id}" references an unknown token type.`,
        { tokenId: token.id, tokenTypeId: token.tokenTypeId },
      );
    }

    if (tokenType.kind !== "primitive" || token.value.kind !== "single") {
      continue;
    }

    if (containsCssVariable(token.value.value)) {
      throw new DocumentValidationError(
        "invalid-primitive-value",
        `Primitive token "${token.id}" cannot contain CSS var() functions.`,
        { tokenId: token.id },
      );
    }

    validatePrimitiveValue(token.id, token.value.value);
  }
}
