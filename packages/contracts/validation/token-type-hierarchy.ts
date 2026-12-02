import type { TokenType } from "@repo/contracts/type";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";

export type TokenTypeHierarchyError = {
  code:
    | "duplicate-id"
    | "wrong-project"
    | "missing-token-type"
    | "self-parent"
    | "cross-project-parent"
    | "cross-category-parent"
    | "depth-limit"
    | "cycle";
  tokenTypeId: string;
  parentTypeId?: string;
  message: string;
};

function indexTokenTypes(
  tokenTypes: readonly TokenType[],
  projectId: string,
  errors: TokenTypeHierarchyError[],
): Map<string, TokenType> {
  const tokenTypesById = new Map<string, TokenType>();

  for (const tokenType of tokenTypes) {
    if (tokenTypesById.has(tokenType.id)) {
      errors.push({
        code: "duplicate-id",
        tokenTypeId: tokenType.id,
        message: `Token type "${tokenType.id}" appears more than once.`,
      });
      continue;
    }

    tokenTypesById.set(tokenType.id, tokenType);

    if (tokenType.projectId !== projectId) {
      errors.push({
        code: "wrong-project",
        tokenTypeId: tokenType.id,
        message: `Token type "${tokenType.id}" belongs to another project.`,
      });
    }
  }

  return tokenTypesById;
}

function validateParentReferences(
  tokenTypes: readonly TokenType[],
  tokenTypesById: Map<string, TokenType>,
  errors: TokenTypeHierarchyError[],
): void {
  for (const tokenType of tokenTypes) {
    const parentTypeId = tokenType.parentTypeId;

    if (parentTypeId === null) {
      continue;
    }

    if (parentTypeId === tokenType.id) {
      errors.push({
        code: "self-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
        message: `Token type "${tokenType.id}" cannot be its own parent.`,
      });
      continue;
    }

    const parentType = tokenTypesById.get(parentTypeId);

    if (!parentType) {
      errors.push({
        code: "missing-token-type",
        tokenTypeId: tokenType.id,
        parentTypeId,
        message: `Parent token type "${parentTypeId}" does not exist.`,
      });
      continue;
    }

    if (parentType.projectId !== tokenType.projectId) {
      errors.push({
        code: "cross-project-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
        message: `A token type cannot have a parent from another project.`,
      });
    }

    if (parentType.category !== tokenType.category) {
      errors.push({
        code: "cross-category-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
        message: `A token type cannot have a parent from another category.`,
      });
    }
  }
}

function validateGraphDepth(
  tokenTypes: readonly TokenType[],
  tokenTypesById: Map<string, TokenType>,
  errors: TokenTypeHierarchyError[],
): void {
  const depths = new Map<string, number>();
  const invalid = new Set<string>();

  for (const tokenType of tokenTypes) {
    if (depths.has(tokenType.id) || invalid.has(tokenType.id)) continue;

    const path: TokenType[] = [];
    const positions = new Map<string, number>();
    let currentId: string | undefined = tokenType.id;
    let baseDepth = -1;
    let cyclic = false;

    while (currentId !== undefined) {
      if (depths.has(currentId)) {
        baseDepth = depths.get(currentId)!;
        break;
      }

      const cycleStart = positions.get(currentId);
      if (cycleStart !== undefined) {
        const cycle = path
          .slice(cycleStart)
          .map((type) => type.id)
          .concat(currentId);
        cyclic = true;
        for (const type of path.slice(cycleStart)) invalid.add(type.id);
        errors.push({
          code: "cycle",
          tokenTypeId: currentId,
          message: `Token type cycle detected: ${cycle.join("→")}.`,
        });
        break;
      }

      const current = tokenTypesById.get(currentId);
      if (!current) break;

      positions.set(current.id, path.length);
      path.push(current);

      if (current.parentTypeId === null || current.parentTypeId === current.id) {
        break;
      }

      currentId = current.parentTypeId;
    }

    if (cyclic) continue;

    let depth = baseDepth;
    for (let index = path.length - 1; index >= 0; index -= 1) {
      const current = path[index]!;
      depth += 1;
      depths.set(current.id, depth);

      if (depth > CONTRACT_LIMITS.tokenTypeHierarchyDepth) {
        errors.push({
          code: "depth-limit",
          tokenTypeId: current.id,
          message:
            `Token type hierarchy exceeds the maximum depth of ` +
            `${CONTRACT_LIMITS.tokenTypeHierarchyDepth}.`,
        });
      }
    }
  }
}

export function validateTokenTypeHierarchy(
  tokenTypes: readonly TokenType[],
  projectId: string,
): TokenTypeHierarchyError[] {
  const errors: TokenTypeHierarchyError[] = [];
  const tokenTypesById = indexTokenTypes(tokenTypes, projectId, errors);

  validateParentReferences(tokenTypes, tokenTypesById, errors);
  validateGraphDepth(tokenTypes, tokenTypesById, errors);

  return errors;
}
