import type { TokenValueViewModel } from "@/features/tokens/model/token/token-graph";
import type { StagedTokenChange } from "@repo/contracts/operation";
import type { TokenKind, TokenReferenceSlot } from "@repo/contracts/validation/enum";

export type StagedChangeOperation = "create" | "update" | "delete";

export type StagedImpactGroup = {
  id: string;
  kind: "delete";
  sourceTokenId: string;
  affectedTokenIds: string[];
  clearedReferences: {
    tokenId: string;
    slot: TokenReferenceSlot;
    beforeTokenId: string;
  }[];
};

export type ChangedRow = {
  operation: StagedChangeOperation;
  rowId: string;
  nameBefore: string;
  nameAfter: string;
  category: string;
  kind: TokenKind;
  tokenType: string;
  tokenTypeId: string;
  before?: TokenValueViewModel;
  after?: TokenValueViewModel;
  change: StagedTokenChange;
  impactGroupId?: string;
};
