import type {
  TokenCategory,
  TokenKind,
} from "@/domain/document/enums";

export const GENERATED_DOCUMENT_SCHEMA_VERSION = 2 as const;

export type GeneratedSingleTokenValue = {
  kind: "single";
  value: string;
};

export type GeneratedModeTokenValue = {
  kind: "modes";
  light?: string;
  dark?: string;
};

export type GeneratedTypographyTokenValue = {
  kind: "typography";
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
};

export type GeneratedUnresolvedTokenValue = {
  kind: "unresolved";
};

export type GeneratedTokenValue =
  | GeneratedSingleTokenValue
  | GeneratedModeTokenValue
  | GeneratedTypographyTokenValue
  | GeneratedUnresolvedTokenValue;

export type GeneratedNestedToken = {
  id: string;
  name: string;
  cssVar: string | null;
  value: GeneratedTokenValue;
};

export type GeneratedTokenType = {
  id: string;
  parentTypeId: string | null;
  name: string;
  kind: TokenKind;
  tokens: GeneratedNestedToken[];
  tokenTypes: GeneratedTokenType[];
};

export type GeneratedTokenCategory = {
  category: TokenCategory;
  tokenTypes: GeneratedTokenType[];
};

export type GeneratedDocumentPayload = {
  schemaVersion: typeof GENERATED_DOCUMENT_SCHEMA_VERSION;
  categories: GeneratedTokenCategory[];
};

export type GeneratedDocumentArtifacts = Readonly<{
  tokensJson: string;
  tokensCss: string;
}>;
