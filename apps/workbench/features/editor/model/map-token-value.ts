import type { DocumentIndex } from "@/domain/document/index";
import {
  findReferencedToken,
  getTokenReferenceMap,
  resolvePrimitiveValue,
} from "@/domain/document/reference-resolution";
import type { TokenValueViewModel } from "@/features/tokens/model/token/token-graph";
import type { Token, TokenType, TokenValue } from "@/domain/document/types";
import type { TokenReferenceSlot } from "@/domain/document/enums";

const slotsByValueKind: Record<TokenValue["kind"], readonly TokenReferenceSlot[]> = {
  single: ["value"],
  modes: ["light", "dark"],
  typography: ["fontSize", "fontWeight", "lineHeight"],
  unresolved: [],
};

function buildMeta(
  index: DocumentIndex,
  tokenId: string,
  tokenType: TokenType,
  value: TokenValue,
): string | undefined {
  switch (value.kind) {
    case "single": {
      if (tokenType.kind === "semantic") {
        const target = findReferencedToken(index, tokenId, "value");
        return target?.name ?? "unset";
      }
      return value.value;
    }
    case "modes": {
      const light = findReferencedToken(index, tokenId, "light");
      const dark = findReferencedToken(index, tokenId, "dark");
      return `${light?.name ?? "unset"} / ${dark?.name ?? "unset"}`;
    }
    case "typography": {
      const fontSize = findReferencedToken(index, tokenId, "fontSize");
      const fontWeight = findReferencedToken(index, tokenId, "fontWeight");
      const lineHeight = findReferencedToken(index, tokenId, "lineHeight");
      return [
        fontSize?.name ?? "unset",
        fontWeight?.name ?? "unset",
        lineHeight?.name ?? "unset",
      ].join(" / ");
    }
    case "unresolved":
      return "unresolved";
  }
}

function buildPreview(
  index: DocumentIndex,
  tokenId: string,
  tokenType: TokenType,
  value: TokenValue,
): TokenValueViewModel["preview"] {
  switch (value.kind) {
    case "single": {
      if (tokenType.kind === "semantic") {
        const resolved = resolvePrimitiveValue(index, tokenId, "value");
        return resolved ? { kind: "single", value: resolved } : undefined;
      }

      return tokenType.category === "color"
        ? { kind: "single", value: value.value }
        : undefined;
    }
    case "modes": {
      const light = resolvePrimitiveValue(index, tokenId, "light");
      const dark = resolvePrimitiveValue(index, tokenId, "dark");

      return light || dark ? { kind: "modes", light, dark } : undefined;
    }
    case "typography": {
      const fontSize = resolvePrimitiveValue(index, tokenId, "fontSize");
      const fontWeight = resolvePrimitiveValue(index, tokenId, "fontWeight");
      const lineHeight = resolvePrimitiveValue(index, tokenId, "lineHeight");

      if (!fontSize || !fontWeight || !lineHeight) return undefined;

      return {
        kind: "typography",
        typography: { fontSize, fontWeight, lineHeight },
      };
    }
    case "unresolved":
      return undefined;
  }
}

export function mapTokenValue(
  index: DocumentIndex,
  token: Token,
  tokenType: TokenType,
): TokenValueViewModel {
  const references = getTokenReferenceMap(
    index,
    token.id,
    slotsByValueKind[token.value.kind],
  );
  const meta = buildMeta(index, token.id, tokenType, token.value);
  const preview = buildPreview(index, token.id, tokenType, token.value);

  return {
    id: token.id,
    name: token.name,
    ...(token.description === undefined ? {} : { description: token.description }),
    value: token.value,
    ...(meta === undefined ? {} : { meta }),
    ...(preview === undefined ? {} : { preview }),
    ...(Object.keys(references).length ? { references } : {}),
  };
}
