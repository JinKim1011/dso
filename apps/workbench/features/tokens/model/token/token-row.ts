import type {
  TokenGraphViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { TokenCategory } from "@/domain/document/enums";

export type TokenRowViewModel = {
  id: string;
  name: string;
  cssVar?: string;
  description?: string;
  meta?: string;
  preview?: TokenValueViewModel["preview"];
  category: TokenCategory;
  kind: TokenGraphViewModel["tokenTypes"][number]["kind"];
  tokenTypeId: string;
  value: TokenValueViewModel;
};

export type TokenRowUpdate = Partial<
  Pick<
    TokenValueViewModel,
    "name" | "description" | "cssVar" | "meta" | "value" | "references"
  >
>;
