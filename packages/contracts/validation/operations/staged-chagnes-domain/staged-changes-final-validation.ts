import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { TokenType } from "@repo/contracts/type";
import type { StagedChangesIndexes } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-index";
import type { StagedChangesDomainIssue } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-preflight";
import { referenceKey } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-references";
import type { ProposedStagedChangesState } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-state";
import {
  findTokenCssVariableConflicts,
  findTypographyClassNameConflicts,
  validateTokenName,
} from "@repo/contracts/validation/token-naming";
import {
  createTokenReferenceLookup,
  validateTokenReferenceWithLookup,
} from "@repo/contracts/validation/token-reference";
import { supportsTokenReferenceSlot } from "@repo/contracts/validation/token-reference-slots";
import {
  expectedValueKind,
  validatePrimitiveTokenValue,
  validateTokenValue,
} from "@repo/contracts/validation/token-value";

export function validateStagedChangesFinalState(
  request: SaveStagedChangesRequest,
  proposed: ProposedStagedChangesState,
  indexes: StagedChangesIndexes,
  tokenTypes: readonly TokenType[],
): StagedChangesDomainIssue[] {
  const issues: StagedChangesDomainIssue[] = [];
  const projectId = request.projectId.toLowerCase();
  const finalTokens = Array.from(proposed.tokens.values());
  const finalReferences = proposed.references;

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

  for (const [className, tokenIds] of findTypographyClassNameConflicts(
    finalTokens,
    new Map(tokenTypes.map((type) => [type.id, type])),
    finalReferences,
  )) {
    for (const tokenId of tokenIds) {
      issues.push({
        code: "duplicate-typography-class-name",
        tokenId,
        field: "name",
        message: `The generated typography class name already exists: .${className}`,
      });
    }
  }

  for (const token of finalTokens) {
    const tokenType = indexes.typeById.get(token.tokenTypeId.toLowerCase());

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

    const token = proposed.tokens.get(change.tokenId.toLowerCase())!;
    const tokenType = indexes.typeById.get(token.tokenTypeId.toLowerCase());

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
        message: `Token type "${tokenType.id}" does not belong to the requested project.`,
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
      const isSemanticSingleReference =
        tokenType.kind === "semantic" &&
        ["spacing", "radius", "motion"].includes(tokenType.category) &&
        token.value.kind === "unresolved";

      if (
        expectedKind &&
        token.value.kind !== expectedKind &&
        !isSemanticSingleReference
      ) {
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
        !indexes.currentReferences.has(referenceKey(token.id, reference.slot)) &&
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

  return issues;
}
