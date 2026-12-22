import type {
  TokenCategory,
  TokenKind,
} from "@/domain/document/enums";
import type { DocumentIndex } from "@/domain/document/index";
import type { AgentContext } from "@/domain/document/types";

export const EXPORT_SCHEMA_VERSION = 2 as const;

export type ResolvedSingleValue = {
  kind: "single";
  value: string;
};

export type ResolvedModeValue = {
  kind: "modes";
  light?: string;
  dark?: string;
};

export type ResolvedTypographyValue = {
  kind: "typography";
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
};

export type ResolvedUnresolvedValue = {
  kind: "unresolved";
};

export type ResolvedTokenValue =
  | ResolvedSingleValue
  | ResolvedModeValue
  | ResolvedTypographyValue
  | ResolvedUnresolvedValue;

export type ExportNestedToken = {
  id: string;
  name: string;
  cssVar: string | null;
  description?: string;
  order: number;
  value: ResolvedTokenValue;
};

export type ExportTokenType = {
  id: string;
  parentTypeId: string | null;
  name: string;
  kind: TokenKind;
  description?: string;
  tokens: ExportNestedToken[];
  tokenTypes: ExportTokenType[];
};

export type ExportCategory = {
  category: TokenCategory;
  tokenTypes: ExportTokenType[];
};

export type ExportPayload = {
  schemaVersion: typeof EXPORT_SCHEMA_VERSION;
  name: string;
  agentContext: AgentContext;
  categories: ExportCategory[];
};

export type ResolvedToken = {
  id: string;
  tokenTypeId: string;
  name: string;
  cssVar: string | null;
  description?: string;
  order: number;
  category: TokenCategory;
  kind: TokenKind;
  type: string;
  value: ResolvedTokenValue;
};

export type ResolvedDocument = Readonly<{
  name: string;
  agentContext: AgentContext;
  index: DocumentIndex;
  tokens: readonly ResolvedToken[];
  cssVarByTokenId: ReadonlyMap<string, string>;
}>;

export type ExportArtifacts = Readonly<{
  tokensJson: string;
  tokensCss: string;
}>;
