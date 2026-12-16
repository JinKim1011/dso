import type {
  Document,
  Token,
  TokenReference,
  TokenType,
} from "@repo/contracts/source-document";
import type { TokenReferenceSlot } from "@repo/contracts/validation/enum";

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
  const tokenById = new Map(document.tokens.map((token) => [token.id, token]));
  const tokenTypeById = new Map(
    document.tokenTypes.map((tokenType) => [tokenType.id, tokenType]),
  );
  const tokensByType = new Map<string, Token[]>();
  const referenceByTokenAndSlot = new Map<
    string,
    Map<TokenReferenceSlot, TokenReference>
  >();

  for (const token of document.tokens) {
    const tokens = tokensByType.get(token.tokenTypeId) ?? [];
    tokens.push(token);
    tokensByType.set(token.tokenTypeId, tokens);
  }

  for (const reference of document.references) {
    let referencesBySlot = referenceByTokenAndSlot.get(reference.referencingTokenId);

    if (!referencesBySlot) {
      referencesBySlot = new Map();
      referenceByTokenAndSlot.set(reference.referencingTokenId, referencesBySlot);
    }

    if (referencesBySlot.has(reference.slot)) {
      throw new Error(
        `Duplicate reference for token "${reference.referencingTokenId}" and slot "${reference.slot}".`,
      );
    }

    referencesBySlot.set(reference.slot, reference);
  }

  return {
    tokenById,
    tokenTypeById,
    tokensByTypeId: tokensByType,
    referenceByTokenAndSlot,
  };
}
