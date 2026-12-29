import type {
  TokenCategory,
  TokenKind,
  TokenReferenceSlot,
} from "@/domain/document/enums";
import type { TokenValue } from "@/domain/document/types";

export type CategoryViewModel = {
  id: string;
  category: TokenCategory;
  tokenTypeIds: string[];
};

export type TokenValueViewModel = {
  id: string;
  name: string;
  description?: string;
  cssVar?: string;
  value: TokenValue;
  meta?: string;
  preview?: TokenValuePreview;
  references?: TokenValueReferences;
};

export type TokenTypeViewModel = {
  id: string;
  parentTypeId: string | null;
  category: TokenCategory;
  type: string;
  kind: TokenKind;
  values: TokenValueViewModel[];
};

export type TokenGraphViewModel = {
  schemaVersion: number;
  root: {
    id: "root";
    label: "Design Tokens";
  };
  categories: CategoryViewModel[];
  tokenTypes: TokenTypeViewModel[];
};

export type TokenReferenceOption = {
  value: string; // referenced token ID
  label: string;
  resolvedValue: string;
  cssVar?: string;
};

export type TypographyReferenceOptions = {
  fontSize: TokenReferenceOption[];
  fontWeight: TokenReferenceOption[];
  lineHeight: TokenReferenceOption[];
};

export type TokenValueDetailUpdate = {
  name: string;
  description?: string;
  meta?: string;
  value?: TokenValue;
  preview?: TokenValuePreview;
  references?: TokenValueReferences;
};

type TokenValueReferences = Partial<Record<TokenReferenceSlot, string>>;

type TokenValuePreview =
  | {
      kind: "single";
      value: string;
    }
  | {
      kind: "modes";
      light?: string;
      dark?: string;
    }
  | {
      kind: "typography";
      typography: {
        fontSize: string;
        fontWeight: string;
        lineHeight: string;
      };
    };
