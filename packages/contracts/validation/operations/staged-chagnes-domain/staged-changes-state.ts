import type {
  CreateStagedTokenChange,
  DeleteStagedTokenChange,
  StagedTokenChange,
  UpdateStagedTokenChange,
} from "@repo/contracts/operation";
import type { Token, TokenReference } from "@repo/contracts/type";
import { referenceKey } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-references";

export type ProposedStagedChangesState = {
  tokens: Map<string, Token>;
  references: TokenReference[];
};

function isCreateChange(change: StagedTokenChange): change is CreateStagedTokenChange {
  return change.operation === "create";
}

function isUpdateChange(change: StagedTokenChange): change is UpdateStagedTokenChange {
  return change.operation === "update";
}

function isDeleteChange(change: StagedTokenChange): change is DeleteStagedTokenChange {
  return change.operation === "delete";
}

function applyReferenceChanges(
  proposedReferences: Map<string, TokenReference>,
  proposedTokens: Map<string, Token>,
  change: StagedTokenChange,
  projectId: string,
): void {
  for (const reference of change.references) {
    const key = referenceKey(change.tokenId, reference.slot);

    if (reference.afterTokenId === null) {
      proposedReferences.delete(key);
      continue;
    }

    const target = proposedTokens.get(reference.afterTokenId.toLowerCase());

    proposedReferences.set(key, {
      projectId,
      referencingTokenId:
        proposedTokens.get(change.tokenId.toLowerCase())?.id ?? change.tokenId,
      referencedTokenId: target?.id ?? reference.afterTokenId.toLowerCase(),
      slot: reference.slot,
    });
  }
}

export function applyStagedChanges(
  changes: readonly StagedTokenChange[],
  tokenById: Map<string, Token>,
  currentReferences: Map<string, TokenReference>,
  projectId: string,
): ProposedStagedChangesState {
  const proposedTokens = new Map(tokenById);
  const proposedReferences = new Map(currentReferences);

  for (const change of changes.filter(isDeleteChange)) {
    proposedTokens.delete(change.tokenId.toLowerCase());
    for (const key of proposedReferences.keys()) {
      const reference = proposedReferences.get(key);
      if (reference?.referencingTokenId.toLowerCase() === change.tokenId.toLowerCase()) {
        proposedReferences.delete(key);
      }
    }
  }

  for (const change of changes.filter(isCreateChange)) {
    proposedTokens.set(change.tokenId.toLowerCase(), {
      id: change.tokenId,
      projectId,
      tokenTypeId: change.tokenTypeId.toLocaleLowerCase(),
      name: change.name,
      cssVar: null,
      value: change.value,
    });
  }

  for (const change of changes.filter(isUpdateChange)) {
    const token = proposedTokens.get(change.tokenId.toLowerCase())!;
    const updated: Token = {
      ...token,
      ...(change.name && { name: change.name.after }),
      ...(change.value && { value: change.value.after }),
    };
    proposedTokens.set(token.id.toLowerCase(), updated);
  }

  for (const change of changes) {
    applyReferenceChanges(proposedReferences, proposedTokens, change, projectId);
  }

  return {
    tokens: proposedTokens,
    references: Array.from(proposedReferences.values()),
  };
}
