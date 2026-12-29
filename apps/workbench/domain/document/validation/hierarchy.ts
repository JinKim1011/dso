import type { DocumentIndex } from "@/domain/document/index";
import type { Document } from "@/domain/document/types";
import {
  isCategory,
  isSupportedTokenKind,
} from "@/domain/document/enums";
import { DocumentValidationError } from "@/domain/document/validation/errors";

export const TOKEN_TYPE_HIERARCHY_DEPTH = 100;

export function validateTokenTypeHierarchy(
  document: Document,
  index: DocumentIndex,
): void {
  const depths = new Map<string, number>();

  for (const tokenType of document.tokenTypes) {
    if (!isCategory(tokenType.category)) {
      throw new DocumentValidationError(
        "unsupported-token-category",
        `Token type "${tokenType.id}" has an unsupported category.`,
        { tokenTypeId: tokenType.id },
      );
    }

    if (!isSupportedTokenKind(tokenType.kind)) {
      throw new DocumentValidationError(
        "unsupported-token-kind",
        `Token type "${tokenType.id}" has an unsupported kind.`,
        { tokenTypeId: tokenType.id },
      );
    }

    if (tokenType.parentTypeId === null) {
      depths.set(tokenType.id, 0);
      continue;
    }

    if (tokenType.parentTypeId === tokenType.id) {
      throw new DocumentValidationError(
        "self-parent-token-type",
        `Token type "${tokenType.id}" cannot be its own parent.`,
        { tokenTypeId: tokenType.id, parentTypeId: tokenType.id },
      );
    }

    const parent = index.tokenTypeById.get(tokenType.parentTypeId);
    if (!parent) {
      throw new DocumentValidationError(
        "missing-parent-token-type",
        `Token type "${tokenType.id}" has an unknown parent token type.`,
        { tokenTypeId: tokenType.id, parentTypeId: tokenType.parentTypeId },
      );
    }

    if (parent.category !== tokenType.category) {
      throw new DocumentValidationError(
        "cross-category-token-type-parent",
        `Token type "${tokenType.id}" has a parent in another category.`,
        { tokenTypeId: tokenType.id, parentTypeId: parent.id },
      );
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();

  function visit(tokenTypeId: string): void {
    if (visited.has(tokenTypeId)) return;
    if (visiting.has(tokenTypeId)) {
      throw new DocumentValidationError(
        "token-type-cycle",
        `Token type "${tokenTypeId}" belongs to a hierarchy cycle.`,
        { tokenTypeId },
      );
    }

    const tokenType = index.tokenTypeById.get(tokenTypeId);
    if (!tokenType) return;

    visiting.add(tokenTypeId);

    if (tokenType.parentTypeId !== null) {
      visit(tokenType.parentTypeId);
    }

    const depth =
      tokenType.parentTypeId === null
        ? 0
        : (depths.get(tokenType.parentTypeId) ?? -1) + 1;
    depths.set(tokenTypeId, depth);

    if (depth > TOKEN_TYPE_HIERARCHY_DEPTH) {
      throw new DocumentValidationError(
        "token-type-depth-limit",
        `Token type "${tokenTypeId}" exceeds the maximum hierarchy depth of ${TOKEN_TYPE_HIERARCHY_DEPTH}.`,
        { tokenTypeId },
      );
    }

    visiting.delete(tokenTypeId);
    visited.add(tokenTypeId);
  }

  for (const tokenType of document.tokenTypes) {
    visit(tokenType.id);
  }
}
