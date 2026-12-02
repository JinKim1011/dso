import type { TokenType } from "@repo/contracts/type";
import { TOKEN_CATEGORIES } from "@repo/contracts/validation/enum";
import type { PublishedReleaseResponse } from "@repo/contracts/operation";
import { TokensJsonRenderError } from "@repo/generator/errors";
import { assertValidTokenTypeHierarchy } from "@repo/generator/token-graph";
import {
  GENERATED_TOKEN_SCHEMA_VERSION,
  LEGACY_GENERATED_TOKEN_SCHEMA_VERSION,
  type GeneratedModeTokenValue,
  type GeneratedToken,
  type GeneratedTokenDocumentV2,
  type GeneratedTokenPayloadV2,
  type GeneratedTokenType,
  type GeneratedTokenValue,
  type GeneratedTypographyTokenValue,
} from "@repo/generator/types";

function compareTokenIds(left: GeneratedToken, right: GeneratedToken): number {
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

function compareTokenTypes(left: TokenType, right: TokenType): number {
  if (left.name !== right.name) {
    return left.name < right.name ? -1 : 1;
  }

  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

function normalizeModeValue(value: GeneratedModeTokenValue): GeneratedModeTokenValue {
  return {
    kind: "modes",
    ...(value.light === undefined ? {} : { light: value.light }),
    ...(value.dark === undefined ? {} : { dark: value.dark }),
  };
}

function normalizeTypographyValue(
  value: GeneratedTypographyTokenValue,
): GeneratedTypographyTokenValue {
  return {
    kind: "typography",
    ...(value.fontSize === undefined ? {} : { fontSize: value.fontSize }),
    ...(value.fontWeight === undefined ? {} : { fontWeight: value.fontWeight }),
    ...(value.lineHeight === undefined ? {} : { lineHeight: value.lineHeight }),
  };
}

function normalizeValue(value: GeneratedTokenValue): GeneratedTokenValue {
  switch (value.kind) {
    case "single":
      return {
        kind: "single",
        value: value.value,
      };

    case "modes":
      return normalizeModeValue(value);

    case "typography":
      return normalizeTypographyValue(value);
  }
}

function normalizeToken(
  token: GeneratedToken,
): GeneratedTokenDocumentV1["tokens"][number] {
  return {
    id: token.id,
    name: token.name,
    cssVar: token.cssVar,
    category: token.category,
    type: token.type,
    kind: token.kind,
    value: normalizeValue(token.value),
  };
}

function normalizeNestedToken(
  token: GeneratedToken,
): GeneratedTokenType["tokens"][number] {
  return {
    id: token.id,
    name: token.name,
    cssVar: token.cssVar,
    value: normalizeValue(token.value),
  };
}

export function buildGeneratedTokenPayload(
  tokenTypes: readonly TokenType[],
  resolvedTokens: readonly GeneratedToken[],
): GeneratedTokenPayloadV2 {
  assertValidTokenTypeHierarchy(tokenTypes);

  const tokenTypeById = new Map(tokenTypes.map((tokenType) => [tokenType.id, tokenType]));
  const childrenByParentId = new Map<string, TokenType[]>();
  const tokensByTypeId = new Map<string, GeneratedToken[]>();
  const tokenIds = new Set<string>();

  for (const token of resolvedTokens) {
    if (tokenIds.has(token.id)) {
      throw new TokensJsonRenderError(`Token "${token.id}" appears more than once.`);
    }
    tokenIds.add(token.id);

    const tokenType = tokenTypeById.get(token.tokenTypeId);
    if (!tokenType) {
      throw new TokensJsonRenderError(
        `Token "${token.id}" references an unknown token type "${token.tokenTypeId}".`,
      );
    }
    if (
      token.category !== tokenType.category ||
      token.type !== tokenType.name ||
      token.kind !== tokenType.kind
    ) {
      throw new TokensJsonRenderError(
        `Token "${token.id}" does not match token type "${tokenType.id}".`,
      );
    }

    const tokens = tokensByTypeId.get(token.tokenTypeId) ?? [];
    tokens.push(token);
    tokensByTypeId.set(token.tokenTypeId, tokens);
  }

  for (const tokenType of tokenTypes) {
    if (tokenType.parentTypeId === null) continue;

    const children = childrenByParentId.get(tokenType.parentTypeId) ?? [];
    children.push(tokenType);
    childrenByParentId.set(tokenType.parentTypeId, children);
  }

  function buildType(tokenType: TokenType): GeneratedTokenType {
    return {
      id: tokenType.id,
      parentTypeId: tokenType.parentTypeId,
      name: tokenType.name,
      kind: tokenType.kind,
      tokens: [...(tokensByTypeId.get(tokenType.id) ?? [])]
        .sort(compareTokenIds)
        .map(normalizeNestedToken),
      tokenTypes: [...(childrenByParentId.get(tokenType.id) ?? [])]
        .sort(compareTokenTypes)
        .map(buildType),
    };
  }

  const categories = TOKEN_CATEGORIES.flatMap((category) => {
    const tokenTypesForCategory = tokenTypes
      .filter(
        (tokenType) =>
          tokenType.category === category && tokenType.parentTypeId === null,
      )
      .sort(compareTokenTypes)
      .map(buildType);

    return tokenTypesForCategory.length === 0
      ? []
      : [{ category, tokenTypes: tokenTypesForCategory }];
  });

  return {
    schemaVersion: GENERATED_TOKEN_SCHEMA_VERSION,
    categories,
  };
}

export function renderTokensJson(
  release: PublishedReleaseResponse,
  resolvedTokens: readonly GeneratedToken[],
): string {
  if (release.release.status !== "published") {
    throw new TokensJsonRenderError("A published release must have published status.");
  }

  if (
    typeof release.release.id !== "string" ||
    release.release.id.length === 0 ||
    typeof release.release.version !== "string" ||
    release.release.version.length === 0
  ) {
    throw new TokensJsonRenderError(
      "A published release must have an id and version.",
    );
  }

  if (
    typeof release.release.publishedAt !== "string" ||
    release.release.publishedAt.length === 0
  ) {
    throw new TokensJsonRenderError("A published release must have a publishedAt.");
  }

  const payload = buildGeneratedTokenPayload(release.tokenTypes, resolvedTokens);
  const document: GeneratedTokenDocumentV2 = {
    schemaVersion: payload.schemaVersion,
    release: {
      id: release.release.id,
      version: release.release.version,
      publishedAt: release.release.publishedAt,
    },
    categories: payload.categories,
  };

  return `${JSON.stringify(document, null, 2)}\n`;
}
