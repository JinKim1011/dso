import type {
  TokenGraphViewModel,
  TokenTypeViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { TokenCategory } from "@repo/contracts/validation/enum";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";

export type TokenTypeForestNode = {
  id: string;
  depth: number;
  type: TokenTypeViewModel;
  children: TokenTypeForestNode[];
};

export type TokenTypeForest = {
  category: TokenCategory;
  roots: TokenTypeForestNode[];
};

export type TokenTypeForestErrorCode =
  | "duplicate-id"
  | "missing-parent"
  | "self-parent"
  | "cross-category-parent"
  | "cycle"
  | "depth-limit";

export type TokenTypeForestError = {
  code: TokenTypeForestErrorCode;
  tokenTypeId: string;
  parentTypeId?: string;
};

export type TokenTypeForestResult =
  | { ok: true; forests: TokenTypeForest[] }
  | { ok: false; errors: TokenTypeForestError[] };

function compareTokenTypes(
  left: TokenTypeViewModel,
  right: TokenTypeViewModel,
): number {
  return (
    left.type.localeCompare(right.type) ||
    left.kind.localeCompare(right.kind) ||
    left.id.localeCompare(right.id)
  );
}

function validateForest(
  tokenTypes: readonly TokenTypeViewModel[],
): TokenTypeForestError[] {
  const errors: TokenTypeForestError[] = [];
  const tokenTypesById = new Map<string, TokenTypeViewModel>();

  for (const tokenType of tokenTypes) {
    if (tokenTypesById.has(tokenType.id)) {
      errors.push({
        code: "duplicate-id",
        tokenTypeId: tokenType.id,
      });
      continue;
    }

    tokenTypesById.set(tokenType.id, tokenType);
  }

  for (const tokenType of tokenTypes) {
    const parentTypeId = tokenType.parentTypeId;

    if (parentTypeId === null) continue;

    if (parentTypeId === tokenType.id) {
      errors.push({
        code: "self-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
      });
      continue;
    }

    const parent = tokenTypesById.get(parentTypeId);

    if (!parent) {
      errors.push({
        code: "missing-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
      });
      continue;
    }

    if (parent.category !== tokenType.category) {
      errors.push({
        code: "cross-category-parent",
        tokenTypeId: tokenType.id,
        parentTypeId,
      });
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();

  function findCycle(tokenTypeId: string, path: string[]): void {
    if (visited.has(tokenTypeId)) return;

    if (visiting.has(tokenTypeId)) {
      const cycleStart = path.indexOf(tokenTypeId);
      const cycleIds =
        cycleStart >= 0 ? path.slice(cycleStart) : [tokenTypeId];

      for (const cycleId of cycleIds) {
        errors.push({
          code: "cycle",
          tokenTypeId: cycleId,
        });
      }
      return;
    }

    const tokenType = tokenTypesById.get(tokenTypeId);
    if (!tokenType) return;

    visiting.add(tokenTypeId);
    path.push(tokenTypeId);

    if (
      tokenType.parentTypeId !== null &&
      tokenType.parentTypeId !== tokenTypeId
    ) {
      findCycle(tokenType.parentTypeId, path);
    }

    path.pop();
    visiting.delete(tokenTypeId);
    visited.add(tokenTypeId);
  }

  for (const tokenType of [...tokenTypes].sort(compareTokenTypes)) {
    findCycle(tokenType.id, []);
  }

  if (errors.some((error) => error.code === "cycle")) {
    return errors;
  }

  const depths = new Map<string, number>();

  function getDepth(tokenTypeId: string): number {
    const knownDepth = depths.get(tokenTypeId);
    if (knownDepth !== undefined) return knownDepth;

    const tokenType = tokenTypesById.get(tokenTypeId);
    if (!tokenType) return -1;

    if (
      tokenType.parentTypeId === tokenType.id ||
      (tokenType.parentTypeId !== null &&
        !tokenTypesById.has(tokenType.parentTypeId))
    ) {
      return -1;
    }

    const depth =
      tokenType.parentTypeId === null
        ? 0
        : getDepth(tokenType.parentTypeId) + 1;
    depths.set(tokenTypeId, depth);

    if (depth > CONTRACT_LIMITS.tokenTypeHierarchyDepth) {
      errors.push({
        code: "depth-limit",
        tokenTypeId,
        parentTypeId: tokenType.parentTypeId ?? undefined,
      });
    }

    return depth;
  }

  for (const tokenType of [...tokenTypes].sort(compareTokenTypes)) {
    getDepth(tokenType.id);
  }

  return errors;
}

export function buildTokenTypeForest(
  model: TokenGraphViewModel,
): TokenTypeForestResult {
  const validationErrors = validateForest(model.tokenTypes);
  if (validationErrors.length > 0) {
    return { ok: false, errors: validationErrors };
  }

  const forests: TokenTypeForest[] = [];

  for (const category of model.categories) {
    const categoryTypes = model.tokenTypes
      .filter((tokenType) => tokenType.category === category.category)
      .sort(compareTokenTypes);
    const tokenTypesById = new Map(
      categoryTypes.map((tokenType) => [tokenType.id, tokenType]),
    );
    const childrenByParentId = new Map<string, TokenTypeViewModel[]>();

    for (const tokenType of categoryTypes) {
      if (tokenType.parentTypeId === null) continue;

      const children = childrenByParentId.get(tokenType.parentTypeId) ?? [];
      children.push(tokenType);
      childrenByParentId.set(tokenType.parentTypeId, children);
    }

    for (const children of childrenByParentId.values()) {
      children.sort(compareTokenTypes);
    }

    function buildNode(
      tokenType: TokenTypeViewModel,
      depth: number,
    ): TokenTypeForestNode {
      return {
        id: tokenType.id,
        depth,
        type: tokenType,
        children: (childrenByParentId.get(tokenType.id) ?? []).map((child) =>
          buildNode(child, depth + 1),
        ),
      };
    }

    const roots = categoryTypes
      .filter(
        (tokenType) =>
          tokenType.parentTypeId === null &&
          tokenTypesById.has(tokenType.id),
      )
      .map((root) => buildNode(root, 0));

    forests.push({
      category: category.category,
      roots,
    });
  }

  return { ok: true, forests };
}
