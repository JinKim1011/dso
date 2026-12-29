import { deriveDocumentCssVariables } from "@/domain/document/css-variable";
import { type DocumentIndex, indexDocument } from "@/domain/document/index";
import { findReferencedToken } from "@/domain/document/reference-resolution";
import type { Document } from "@/domain/document/types";
import type {
  ResolvedDocument,
  ResolvedModeValue,
  ResolvedTokenValue,
  ResolvedTypographyValue,
} from "@/features/export/model/types";

function resolvePrimitiveAlias(
  index: DocumentIndex,
  cssVarByTokenId: ReadonlyMap<string, string>,
  tokenId: string,
  slot: "value" | "light" | "dark" | "fontSize" | "fontWeight" | "lineHeight",
): string | undefined {
  const target = findReferencedToken(index, tokenId, slot);
  if (!target) return undefined;

  const targetType = index.tokenTypeById.get(target.tokenTypeId);
  if (!targetType || targetType.kind !== "primitive") return undefined;

  if (target.value.kind !== "single") return undefined;
  return cssVarByTokenId.get(target.id)
    ? `var(${cssVarByTokenId.get(target.id)})`
    : undefined;
}

function resolveValue(
  index: DocumentIndex,
  cssVarByTokenId: ReadonlyMap<string, string>,
  tokenId: string,
  tokenTypeId: string,
): ResolvedTokenValue {
  const token = index.tokenById.get(tokenId);
  const tokenType = index.tokenTypeById.get(tokenTypeId);
  if (!token || !tokenType) return { kind: "unresolved" };

  if (tokenType.kind === "primitive") {
    if (token.value.kind === "single") {
      return { kind: "single", value: token.value.value };
    }
    return { kind: "unresolved" };
  }

  if (token.value.kind === "single") {
    const alias = resolvePrimitiveAlias(index, cssVarByTokenId, tokenId, "value");
    return alias ? { kind: "single", value: alias } : { kind: "unresolved" };
  }

  if (token.value.kind === "modes") {
    const value: ResolvedModeValue = { kind: "modes" };
    const light = resolvePrimitiveAlias(index, cssVarByTokenId, tokenId, "light");
    const dark = resolvePrimitiveAlias(index, cssVarByTokenId, tokenId, "dark");
    if (light) value.light = light;
    if (dark) value.dark = dark;
    return value;
  }

  if (token.value.kind === "typography") {
    const value: ResolvedTypographyValue = { kind: "typography" };
    const fontSize = resolvePrimitiveAlias(index, cssVarByTokenId, tokenId, "fontSize");
    const fontWeight = resolvePrimitiveAlias(
      index,
      cssVarByTokenId,
      tokenId,
      "fontWeight",
    );
    const lineHeight = resolvePrimitiveAlias(
      index,
      cssVarByTokenId,
      tokenId,
      "lineHeight",
    );
    if (fontSize) value.fontSize = fontSize;
    if (fontWeight) value.fontWeight = fontWeight;
    if (lineHeight) value.lineHeight = lineHeight;
    return value;
  }

  return { kind: "unresolved" };
}

export function resolveDocument(document: Document): ResolvedDocument {
  const index = indexDocument(document);
  const cssVarByTokenId = deriveDocumentCssVariables(index);
  const tokens = [...index.tokenById.values()].map((token) => {
    const tokenType = index.tokenTypeById.get(token.tokenTypeId);
    if (!tokenType) {
      throw new Error(`Token "${token.id}" references an unknown token type.`);
    }

    return {
      id: token.id,
      tokenTypeId: token.tokenTypeId,
      name: token.name,
      cssVar: cssVarByTokenId.get(token.id) ?? null,
      description: token.description,
      order: token.order,
      category: tokenType.category,
      kind: tokenType.kind,
      type: tokenType.name,
      value: resolveValue(index, cssVarByTokenId, token.id, token.tokenTypeId),
    };
  });

  return {
    name: document.name,
    agentContext: document.agentContext,
    index,
    tokens,
    cssVarByTokenId,
  };
}
