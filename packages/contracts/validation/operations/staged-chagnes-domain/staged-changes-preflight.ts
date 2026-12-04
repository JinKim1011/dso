import type { SaveStagedChangesRequest } from "@repo/contracts/operation";
import type { TokenReference } from "@repo/contracts/type";
import { sameValue } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-equality";
import type { StagedChangesIndexes } from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-index";
import {
  referenceKey,
  sameId,
} from "@repo/contracts/validation/operations/staged-chagnes-domain/staged-changes-references";
import type { TokenReferenceValidationError } from "@repo/contracts/validation/token-reference";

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
    | "duplicate-typography-class-name"
    | "unsupported-slot"
    | "duplicate-reference"
    | "no-changes"
    | TokenReferenceValidationError["code"];
  tokenId: string;
  referencedTokenId?: string;
  field: string;
  message: string;
};

export function validateStagedChangesPreflight(
  request: SaveStagedChangesRequest,
  indexes: StagedChangesIndexes,
  references: readonly TokenReference[],
): StagedChangesDomainIssue[] {
  const issues: StagedChangesDomainIssue[] = [];
  const projectId = request.projectId.toLowerCase();

  const seenReferences = new Set<string>();

  for (const reference of references) {
    const key = referenceKey(reference.referencingTokenId, reference.slot);

    if (seenReferences.has(key)) {
      issues.push({
        code: "duplicate-reference",
        tokenId: reference.referencingTokenId,
        field: `references.${reference.slot}`,
        message: `Multiple references exist for slot "${reference.slot}".`,
      });
    }

    seenReferences.add(key);
  }

  const operationByTokenId = new Map<string, (typeof request.changes)[number]>();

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
    const token = indexes.tokenById.get(change.tokenId.toLowerCase());

    if (change.operation === "create") {
      if (token) {
        issues.push({
          code: "duplicate-token",
          tokenId: change.tokenId,
          field: "tokenId",
          message: `Token "${change.tokenId}" already exists.`,
        });
      }

      const tokenType = indexes.typeById.get(change.tokenTypeId.toLowerCase());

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

      const outgoing = references.filter(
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
      const current = indexes.currentReferences.get(
        referenceKey(token.id, reference.slot),
      );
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

  return issues;
}
