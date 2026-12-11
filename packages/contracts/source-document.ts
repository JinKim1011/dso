import type {
  TokenCategory,
  TokenKind,
  TokenReferenceSlot,
} from "@repo/contracts/validation/enum";

export const SOURCE_DOCUMENT_SCHEMA_VERSION = 1 as const;

export type AgentContext = {
  purpose: string;
  usage: string;
  constraints: string;
};

export type TokenType = {
  id: string;
  parentTypeId: string | null;
  category: TokenCategory;
  name: string;
  kind: TokenKind;
  description?: string;
};

export type SingleTokenValue = {
  kind: "single";
  value: string;
};

export type ModeTokenValue = {
  kind: "modes";
};

export type TypographyTokenValue = {
  kind: "typography";
};

export type UnresolvedTokenValue = {
  kind: "unresolved";
};

export type TokenValue =
  SingleTokenValue | ModeTokenValue | TypographyTokenValue | UnresolvedTokenValue;

export type Token = {
  id: string;
  tokenTypeId: string;
  name: string;
  cssVar: string | null;
  description?: string;
  order: number;
  value: TokenValue;
};

export type TokenReference = {
  referencingTokenId: string;
  referencedTokenId: string;
  slot: TokenReferenceSlot;
};

export type SourceDocument = {
  schemaVersion: typeof SOURCE_DOCUMENT_SCHEMA_VERSION;
  name: string;
  agentContext: AgentContext;
  tokenTypes: TokenType[];
  tokens: Token[];
  references: TokenReference[];
};
