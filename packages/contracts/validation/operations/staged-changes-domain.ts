import type {
  CreateStagedTokenChange,
  DeleteStagedTokenChange,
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
    | "duplicate-token"
    | "conflict"
    | "invalid-value"
    | "invalid-name"
    | "duplicate-css-variable"
    | "unsupported-slot"
    | "duplicate-reference"
    | "no-changes"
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

function isDeleteChange(change: StagedTokenChange): change is DeleteStagedTokenChange {
  return change.operation === "delete";
}

function sameToken(left: Token, right: Token): boolean {
  return (
    left.id === right.id &&
    left.projectId === right.projectId &&
    left.tokenTypeId === right.tokenTypeId &&
    left.name === right.name &&
    left.cssVar === right.cssVar &&
    sameValue(left.value, right.value)
  );
}

function sameReference(left: TokenReference, right: TokenReference): boolean {
  return (
    sameId(left.referencingTokenId, right.referencingTokenId) &&
    sameId(left.referencedTokenId, right.referencedTokenId) &&
    sameId(left.projectId, right.projectId) &&
    left.slot === right.slot
  );
}

function applyReferenceChanges(
  proposedReferences: Map<string, TokenReference>,
  proposedTokens: Map<string, Token>,
  change: StagedTokenChange,
  projectId: string,
) {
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

  const operationByTokenId = new Map<string, StagedTokenChange>();
  for (const change of request.changes) {
    const tokenId = change.tokenId.toLowerCase();
    if (operationByTokenId.has(tokenId)) {
      issues.push({
        code: "duplicate-token",
        tokenId: change.tokenId,
        field: "tokenId",
        message: `Only one operation may be submitted for token "${change.tokenId}".`,
      });
    } else {
      operationByTokenId.set(tokenId, change);
    }
  }

  for (const change of request.changes) {
    const token = tokenById.get(change.tokenId.toLowerCase());

    if (change.operation === "create") {
      if (token) {
        issues.push({
          code: "duplicate-token",
          tokenId: change.tokenId,
          field: "tokenId",
          message: `Token "${change.tokenId}" already exists.`,
        });
      }

      const tokenType = typeById.get(change.tokenTypeId.toLowerCase());
      if (!tokenType) {
        issues.push({
          code: "missing-token-type",
          tokenId: change.tokenId,
          field: "tokenTypeId",
          message: `Token type "${change.tokenTypeId}" does not exist.`,
        });
      } else if (tokenType.projectId.toLowerCase() !== projectId) {
        issues.push({
          code: "wrong-project",
          tokenId: change.tokenId,
          field: "tokenTypeId",
          message: `Token type "${change.tokenTypeId}" does not belong to the requested project.`,
        });
      }
      continue;
    }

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

    if (
      change.operation === "update" &&
      change.name &&
      change.name.before !== token.name
    ) {
      issues.push({
        code: "conflict",
        tokenId: token.id,
        field: "name",
        message: "Token name has changed.",
      });
    }
    if (
      change.operation === "update" &&
      change.value &&
      !sameValue(change.value.before, token.value)
    ) {
      issues.push({
        code: "conflict",
        tokenId: token.id,
        field: "value",
        message: "Token value has changed.",
      });
    }
    if (change.operation === "delete") {
      if (change.name !== token.name) {
        issues.push({
          code: "conflict",
          tokenId: token.id,
          field: "name",
          message: "Token name has changed.",
        });
      }
      if (!sameValue(change.value, token.value)) {
        issues.push({
          code: "conflict",
          tokenId: token.id,
          field: "value",
          message: "Token value has changed.",
        });
      }
      const outgoing = [...currentReferences.values()].filter(
        (reference) =>
          reference.referencingTokenId.toLowerCase() === token.id.toLowerCase(),
      );
      for (const expected of outgoing) {
        if (
          !change.references.some(
            (candidate) =>
              candidate.slot === expected.slot &&
              sameId(candidate.beforeTokenId, expected.referencedTokenId) &&
              candidate.afterTokenId === null,
          )
        ) {
          issues.push({
            code: "conflict",
            tokenId: token.id,
            field: `references.${expected.slot}`,
            message: `Outgoing reference in slot "${expected.slot}" must be included in the delete operation.`,
          });
        }
      }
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
    request.changes,
    tokenById,
    currentReferences,
    projectId,
  );
  const finalTokens = Array.from(proposedState.tokens.values());
  const finalReferences = proposedState.references;

  const changedIdentityIds = new Set(
    request.changes
      .filter(
        (change) =>
          change.operation === "create" ||
          (change.operation === "update" && change.name !== undefined),
      )
      .map((change) => change.tokenId.toLowerCase()),
  );

  for (const token of finalTokens) {
    if (!changedIdentityIds.has(token.id.toLowerCase())) continue;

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

  for (const change of request.changes) {
    if (change.operation === "delete") continue;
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

    if (
      change.operation === "create" ||
      (change.operation === "update" && change.value)
    ) {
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

  const tokensUnchanged =
    finalTokens.length === tokens.length &&
    finalTokens.every((token) => {
      const original = tokenById.get(token.id.toLowerCase());
      return original !== undefined && sameToken(original, token);
    });
  const referencesUnchanged =
    finalReferences.length === references.length &&
    finalReferences.every((reference) =>
      references.some((original) => sameReference(original, reference)),
    );
  if (tokensUnchanged && referencesUnchanged) {
    return {
      success: false,
      issues: [
        {
          code: "no-changes",
          tokenId: request.changes[0]?.tokenId ?? "",
          field: "changes",
          message: "The staged operations do not change the final state.",
        },
      ],
    };
  }

  return { success: true, tokens: finalTokens, references: finalReferences };
}
