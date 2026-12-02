import type { Token, TokenReference, TokenType } from "@repo/contracts/type";
import { referenceKey } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-references";

export type StagedChangesIndexes = {
  tokenById: Map<string, Token>;
  typeById: Map<string, TokenType>;
  currentReferences: Map<string, TokenReference>;
};

export function createStagedChangesIndexes(
  tokens: readonly Token[],
  tokenTypes: readonly TokenType[],
  references: readonly TokenReference[],
): StagedChangesIndexes {
  return {
    tokenById: new Map(tokens.map((token) => [token.id.toLowerCase(), token])),
    typeById: new Map(tokenTypes.map((type) => [type.id.toLowerCase(), type])),
    currentReferences: new Map(
      references.map((reference) => [
        referenceKey(reference.referencingTokenId, reference.slot),
        reference,
      ]),
    ),
  };
}
