import type {
  ResolvedDocument,
  ResolvedToken,
} from "@/features/export/model/types";
import {
  EXPORT_SCHEMA_VERSION,
  type ExportPayload,
  type ExportCategory,
  type ExportNestedToken,
  type ExportTokenType,
  type ResolvedTokenValue,
  type ResolvedModeValue,
  type ResolvedTypographyValue,
} from "@/features/export/model/types";
import { TOKEN_CATEGORIES } from "@/domain/document/enums";
import type { TokenType } from "@/domain/document/types";

function compareIds(left: { id: string }, right: { id: string }): number {
  return left.id.localeCompare(right.id);
}

function compareTokenTypes(left: TokenTypeShape, right: TokenTypeShape): number {
  const nameComparison = left.name.localeCompare(right.name);
  return nameComparison !== 0 ? nameComparison : left.id.localeCompare(right.id);
}

type TokenTypeShape = {
  id: string;
  name: string;
};

function normalizeValue(value: ResolvedTokenValue): ResolvedTokenValue {
  if (value.kind === "modes") {
    const result: ResolvedModeValue = { kind: "modes" };
    if (value.light !== undefined) result.light = value.light;
    if (value.dark !== undefined) result.dark = value.dark;
    return result;
  }

  if (value.kind === "typography") {
    const result: ResolvedTypographyValue = { kind: "typography" };
    if (value.fontSize !== undefined) result.fontSize = value.fontSize;
    if (value.fontWeight !== undefined) result.fontWeight = value.fontWeight;
    if (value.lineHeight !== undefined) result.lineHeight = value.lineHeight;
    return result;
  }

  return value;
}

export function buildExportPayload(
  resolved: ResolvedDocument,
): ExportPayload {
  const tokenTypeById = resolved.index.tokenTypeById;
  const tokensByTypeId = new Map<string, ResolvedToken[]>();

  for (const token of resolved.tokens) {
    const tokens = tokensByTypeId.get(token.tokenTypeId) ?? [];
    tokens.push(token);
    tokensByTypeId.set(token.tokenTypeId, tokens);
  }

  const childrenByParentId = new Map<string, TokenType[]>();
  for (const tokenType of resolved.index.tokenTypeById.values()) {
    if (tokenType.parentTypeId === null) continue;
    const children = childrenByParentId.get(tokenType.parentTypeId) ?? [];
    children.push(tokenType);
    childrenByParentId.set(tokenType.parentTypeId, children);
  }

  function buildNestedToken(token: ResolvedToken): ExportNestedToken {
    return {
      id: token.id,
      name: token.name,
      cssVar: token.cssVar,
      ...(token.description === undefined ? {} : { description: token.description }),
      order: token.order,
      value: normalizeValue(token.value),
    };
  }

  function buildType(tokenTypeId: string): ExportTokenType {
    const tokenType = tokenTypeById.get(tokenTypeId);
    if (!tokenType) throw new Error(`Unknown token type "${tokenTypeId}".`);

    return {
      id: tokenType.id,
      parentTypeId: tokenType.parentTypeId,
      name: tokenType.name,
      kind: tokenType.kind,
      ...(tokenType.description === undefined
        ? {}
        : { description: tokenType.description }),
      tokens: [...(tokensByTypeId.get(tokenType.id) ?? [])]
        .sort(compareIds)
        .map(buildNestedToken),
      tokenTypes: [...(childrenByParentId.get(tokenType.id) ?? [])]
        .sort(compareTokenTypes)
        .map((child) => buildType(child.id)),
    };
  }

  const categories: ExportCategory[] = [];

  for (const category of TOKEN_CATEGORIES) {
    const roots = [...resolved.index.tokenTypeById.values()]
      .filter(
        (tokenType) =>
          tokenType.category === category && tokenType.parentTypeId === null,
      )
      .sort(compareTokenTypes)
      .map((tokenType) => buildType(tokenType.id));

    if (roots.length > 0) {
      categories.push({ category, tokenTypes: roots });
    }
  }

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    name: resolved.name,
    agentContext: resolved.agentContext,
    categories,
  };
}

export function renderArtifactsJson(resolved: ResolvedDocument): string {
  return `${JSON.stringify(buildExportPayload(resolved), null, 2)}\n`;
}
