import type {
  Document,
  Token,
  TokenReference,
  TokenType,
} from "@/domain/document/types";
import type { TokenReferenceSlot } from "@/domain/document/enums";
import { DocumentValidationError } from "@/domain/document/validation/errors";

export type DocumentIndex = {
  tokenById: ReadonlyMap<string, Token>;
  tokenTypeById: ReadonlyMap<string, TokenType>;
  tokensByTypeId: ReadonlyMap<string, readonly Token[]>;
  referenceByTokenAndSlot: ReadonlyMap<
    string,
    ReadonlyMap<TokenReferenceSlot, TokenReference>
  >;
};

export function indexDocument(document: Document): DocumentIndex {
  const tokenById = new Map<string, Token>();
  const tokenTypeById = new Map<string, TokenType>();
  const tokensByTypeId = new Map<string, Token[]>();
  const referenceByTokenAndSlot = new Map<
    string,
    Map<TokenReferenceSlot, TokenReference>
  >();

  for (const tokenType of document.tokenTypes) {
    if (tokenTypeById.has(tokenType.id)) {
      throw new DocumentValidationError(
        "duplicate-token-type",
        `Token type "${tokenType.id}" appears more than once.`,
        { tokenTypeId: tokenType.id },
      );
    }

    tokenTypeById.set(tokenType.id, tokenType);
  }

  for (const token of document.tokens) {
    if (tokenById.has(token.id)) {
      throw new DocumentValidationError(
        "duplicate-token",
        `Token "${token.id}" appears more than once.`,
        { tokenId: token.id },
      );
    }

    tokenById.set(token.id, token);
    const tokensForType = tokensByTypeId.get(token.tokenTypeId) ?? [];
    tokensForType.push(token);
    tokensByTypeId.set(token.tokenTypeId, tokensForType);
  }

  for (const reference of document.references) {
    let referencesBySlot =
      referenceByTokenAndSlot.get(reference.referencingTokenId);

    if (!referencesBySlot) {
      referencesBySlot = new Map();
      referenceByTokenAndSlot.set(reference.referencingTokenId, referencesBySlot);
    }

    if (referencesBySlot.has(reference.slot)) {
      throw new DocumentValidationError(
        "duplicate-reference-slot",
        `Duplicate reference for token "${reference.referencingTokenId}" and slot "${reference.slot}".`,
        {
          tokenId: reference.referencingTokenId,
          slot: reference.slot,
          targetTokenId: reference.referencedTokenId,
        },
      );
    }

    referencesBySlot.set(reference.slot, reference);
  }

  return {
    tokenById,
    tokenTypeById,
    tokensByTypeId,
    referenceByTokenAndSlot,
  };
}
