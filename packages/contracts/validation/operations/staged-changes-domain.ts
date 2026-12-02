import type {
  SaveStagedChangesRequest,
  StagedTokenChange,
  UpdateStagedTokenChange,
} from "@repo/contracts/operation";
import type {
  Token,
  TokenReference,
  TokenReferenceSlot,
  TokenType,
  TokenValue,
} from "@repo/contracts/type";
import {
  findTokenCssVariableConflicts,
  validateTokenName,
} from "@repo/contracts/validation/token-naming";
import {
  type TokenReferenceValidationError,
  createTokenReferenceLookup,
  validateTokenReferenceWithLookup,
} from "@repo/contracts/validation/token-reference";
import { supportsTokenReferenceSlot } from "@repo/contracts/validation/token-reference-slots";
import {
  expectedValueKind,
  validatePrimitiveTokenValue,
  validateTokenValue,
} from "@repo/contracts/validation/token-value";

export type StagedChangesDomainIssue = {
  code:
    | "missing-token"
    | "wrong-project"
    | "missing-token-type"
    | "conflict"
    | "invalid-value"
    | "invalid-name"
    | "duplicate-css-variable"
    | "unsupported-slot"
    | "duplicate-reference"
    | TokenReferenceValidationError["code"];
  tokenId: string;
  referencedTokenId?: string;
  field: string;
  message: string;
};

export type StagedChangesDomainResult =
  | { success: true; tokens: Token[]; references: TokenReference[] }
  | { success: false; issues: StagedChangesDomainIssue[] };

function referenceKey(tokenId: string, slot: TokenReferenceSlot): string {
  return JSON.stringify([tokenId.toLowerCase(), slot]);
}

function sameValue(left: TokenValue, right: TokenValue): boolean {
  if (left.kind !== right.kind) return false;

  switch (left.kind) {
    case "single":
      return right.kind === "single" && left.value === right.value;
    case "modes":
      return right.kind === "modes";
    case "typography":
      return right.kind === "typography";
    case "unresolved":
      return right.kind === "unresolved";
  }
}

function sameId(left: string | null, right: string | null): boolean {
  return left?.toLowerCase() === right?.toLowerCase();
}

function isCreateChange(change: StagedTokenChange): change is CreateStagedTokenChange {
  return change.operation === "create";
}

function isUpdateChange(change: StagedTokenChange): change is UpdateStagedTokenChange {
  return change.operation === "update";
}

function applyChanges(
  changes: readonly StagedTokenChange[],
  tokenById: Map<string, Token>,
  currentReferences: Map<string, TokenReference>,
  projectId: string,
): { tokens: Map<string, Token>; references: TokenReference[] } {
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
      tokenTypeId: change.tokenTypeId,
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

export function validateSaveStagedChanges(
  request: SaveStagedChangesRequest,
  tokens: readonly Token[],
  tokenTypes: readonly TokenType[],
  references: readonly TokenReference[],
): StagedChangesDomainResult {
  const unsupportedOperation = request.changes.find(
    (change) => change.operation !== "update",
  );

  if (unsupportedOperation) {
    return {
      success: false,
      issues: [
        {
          code: "invalid-value",
          tokenId: unsupportedOperation.tokenId,
          field: "operation",
          message: `Operation "${unsupportedOperation.operation}" is not implemented.`,
        },
      ],
    };
  }

  const issues: StagedChangesDomainIssue[] = [];
  const projectId = request.projectId.toLowerCase();
  const tokenById = new Map(tokens.map((token) => [token.id.toLowerCase(), token]));
  const typeById = new Map(tokenTypes.map((type) => [type.id.toLowerCase(), type]));
  const currentReferences = new Map<string, TokenReference>();

  for (const reference of references) {
    const key = referenceKey(reference.referencingTokenId, reference.slot);
    if (currentReferences.has(key)) {
      issues.push({
        code: "duplicate-reference",
        tokenId: reference.referencingTokenId,
        field: `references.${reference.slot}`,
        message: `Multiple references exist for slot "${reference.slot}".`,
      });
    }
    currentReferences.set(key, reference);
  }

  const updateChanges = request.changes.filter(isUpdateChange);

  for (const change of updateChanges) {
    const token = tokenById.get(change.tokenId.toLowerCase());
    if (!token) {
      issues.push({
        code: "missing-token",
        tokenId: change.tokenId,
        field: "tokenId",
        message: `Token "${change.tokenId}" does not exist in the project.`,
      });
      continue;
    }
    if (token.projectId.toLowerCase() !== projectId) {
      issues.push({
        code: "wrong-project",
        tokenId: change.tokenId,
        field: "tokenId",
        message: `Token "${change.tokenId}" does not belong to the requested project.`,
      });
      continue;
    }

    if (change.name && change.name.before !== token.name) {
      issues.push({
        code: "conflict",
        tokenId: token.id,
        field: "name",
        message: "Token name has changed.",
      });
    }
    if (change.value && !sameValue(change.value.before, token.value)) {
      issues.push({
        code: "conflict",
        tokenId: token.id,
        field: "value",
        message: "Token value has changed.",
      });
    }
    for (const reference of change.references) {
      const current = currentReferences.get(referenceKey(token.id, reference.slot));
      if (!sameId(reference.beforeTokenId, current?.referencedTokenId ?? null)) {
        issues.push({
          code: "conflict",
          tokenId: token.id,
          field: `references.${reference.slot}`,
          message: `Reference in slot "${reference.slot}" has changed.`,
        });
      }
    }
  }

  if (issues.length > 0) return { success: false, issues };

  const proposedState = applyChanges(
    updateChanges,
    tokenById,
    currentReferences,
    projectId,
  );
  const finalTokens = Array.from(proposedState.tokens.values());
  const finalReferences = proposedState.references;

  const renamedTokenIds = new Set(
    updateChanges
      .filter((change) => change.name)
      .map((change) => change.tokenId.toLowerCase()),
  );

  for (const token of finalTokens) {
    if (!renamedTokenIds.has(token.id.toLowerCase())) continue;

    const nameError = validateTokenName(token.name);

    if (nameError) {
      issues.push({
        code: "invalid-name",
        tokenId: token.id,
        field: "name",
        message: nameError,
      });
    }
  }

  for (const [cssVariable, tokenIds] of findTokenCssVariableConflicts(
    finalTokens,
    new Map(tokenTypes.map((type) => [type.id, type])),
  )) {
    for (const tokenId of tokenIds) {
      issues.push({
        code: "duplicate-css-variable",
        tokenId,
        field: "name",
        message: `The generated token path already exists: ${cssVariable}`,
      });
    }
  }

  for (const token of finalTokens) {
    const tokenType = typeById.get(token.tokenTypeId.toLowerCase());
    if (tokenType?.kind !== "primitive") continue;
    for (const issue of validatePrimitiveTokenValue(token.value)) {
      issues.push({
        code: "invalid-value",
        tokenId: token.id,
        field: issue.field,
        message: issue.message,
      });
    }
  }

  for (const change of updateChanges) {
    const token = proposedState.tokens.get(change.tokenId.toLowerCase())!;
    const tokenType = typeById.get(token.tokenTypeId.toLowerCase());
    if (!tokenType) {
      issues.push({
        code: "missing-token-type",
        tokenId: token.id,
        field: "tokenTypeId",
        message: `Token type "${token.tokenTypeId}" does not exist.`,
      });
      continue;
    }
    if (tokenType.projectId.toLowerCase() !== projectId) {
      issues.push({
        code: "wrong-project",
        tokenId: token.id,
        field: "tokenTypeId",
        message: `Token type "${token.tokenTypeId}" does not belong to the requested project.`,
      });
      continue;
    }

    if (change.value) {
      for (const issue of validateTokenValue(token.value)) {
        issues.push({
          code: "invalid-value",
          tokenId: token.id,
          field: issue.field,
          message: issue.message,
        });
      }
      const expectedKind = expectedValueKind(tokenType);
      if (expectedKind && token.value.kind !== expectedKind) {
        issues.push({
          code: "invalid-value",
          tokenId: token.id,
          field: "value.kind",
          message: `Token type "${tokenType.id}" requires value kind "${expectedKind}".`,
        });
      }
    }

    for (const reference of change.references) {
      if (
        reference.afterTokenId === null &&
        !currentReferences.has(referenceKey(token.id, reference.slot)) &&
        (tokenType.kind === "primitive" ||
          !supportsTokenReferenceSlot(token, tokenType, reference.slot))
      ) {
        issues.push({
          code: "unsupported-slot",
          tokenId: token.id,
          field: `references.${reference.slot}`,
          message: `Token does not support the "${reference.slot}" slot.`,
        });
      }
    }
  }

  const lookup = createTokenReferenceLookup(finalTokens, tokenTypes);

  for (const reference of finalReferences) {
    for (const issue of validateTokenReferenceWithLookup(reference, lookup, projectId)) {
      issues.push({
        ...issue,
        tokenId: reference.referencingTokenId,
        referencedTokenId: reference.referencedTokenId,
        field: `references.${reference.slot}`,
      });
    }
  }

  if (issues.length > 0) return { success: false, issues };
  return { success: true, tokens: finalTokens, references: finalReferences };
}
