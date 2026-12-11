import {
  SOURCE_DOCUMENT_SCHEMA_VERSION,
  type AgentContext,
  type Document,
  type Token,
  type TokenReference,
  type TokenType,
  type TokenValue,
} from "@repo/contracts/source-document";
import type { TokenReferenceSlot } from "@repo/contracts/validation/enum";

export const DEFAULT_AGENT_CONTEXT: AgentContext = {
  purpose: "TBD",
  usage: "TBD",
  constraints: "TBD",
};

export function createDocument(name: string): Document {
  return {
    schemaVersion: SOURCE_DOCUMENT_SCHEMA_VERSION,
    name,
    agentContext: { ...DEFAULT_AGENT_CONTEXT },
    tokenTypes: [],
    tokens: [],
    references: [],
  };
}

export function setDocumentName(document: Document, name: string): Document {
  return { ...document, name };
}

export function setAgentContext(
  document: Document,
  agentContext: AgentContext,
): Document {
  return {
    ...document,
    agentContext: { ...agentContext },
  };
}

export function setTokenType(document: Document, tokenType: TokenType): Document {
  const exists = document.tokenTypes.some((item) => item.id === tokenType.id);

  return {
    ...document,
    tokenTypes: exists
      ? document.tokenTypes.map((item) => (item.id === tokenType.id ? tokenType : item))
      : [...document.tokenTypes, tokenType],
  };
}

export function setToken(document: Document, token: Token): Document {
  const exists = document.tokens.some((item) => item.id === token.id);

  return {
    ...document,
    tokens: exists
      ? document.tokens.map((item) => (item.id === token.id ? token : item))
      : [...document.tokens, token],
  };
}

export function setTokenValue(
  document: Document,
  tokenId: string,
  value: TokenValue,
): Document {
  return {
    ...document,
    tokens: document.tokens.map((token) =>
      token.id === tokenId ? { ...token, value } : token,
    ),
  };
}

export function setTokenReference(
  document: Document,
  reference: TokenReference,
): Document {
  const references = document.references.filter(
    (item) =>
      !(
        item.referencingTokenId === reference.referencingTokenId &&
        item.slot === reference.slot
      ),
  );

  return {
    ...document,
    references: [...references, reference],
  };
}

export function clearTokenReference(
  document: Document,
  referencingTokenId: string,
  slot: TokenReferenceSlot,
): Document {
  return {
    ...document,
    references: document.references.filter(
      (reference) =>
        !(reference.referencingTokenId === referencingTokenId && reference.slot === slot),
    ),
  };
}

export function removeToken(document: Document, tokenId: string): Document {
  return {
    ...document,
    tokens: document.tokens.filter((token) => token.id !== tokenId),
    references: document.references.filter(
      (reference) =>
        reference.referencingTokenId !== tokenId &&
        reference.referencedTokenId !== tokenId,
    ),
  };
}

export function removeTokenType(document: Document, tokenTypeId: string): Document {
  const removedTypeIds = new Set([tokenTypeId]);

  let foundChild = true;

  while (foundChild) {
    foundChild = false;

    for (const tokenType of document.tokenTypes) {
      if (
        tokenType.parentTypeId !== null &&
        removedTypeIds.has(tokenType.parentTypeId) &&
        !removedTypeIds.has(tokenType.id)
      ) {
        removedTypeIds.add(tokenType.id);

        foundChild = true;
      }
    }
  }

  const removedTokenIds = new Set(
    document.tokens
      .filter((token) => removedTypeIds.has(token.tokenTypeId))
      .map((token) => token.id),
  );

  return {
    ...document,
    tokenTypes: document.tokenTypes.filter(
      (tokenType) => !removedTypeIds.has(tokenType.id),
    ),
    tokens: document.tokens.filter((token) => !removedTokenIds.has(token.id)),
    references: document.references.filter(
      (reference) =>
        !removedTokenIds.has(reference.referencingTokenId) &&
        !removedTokenIds.has(reference.referencedTokenId),
    ),
  };
}
