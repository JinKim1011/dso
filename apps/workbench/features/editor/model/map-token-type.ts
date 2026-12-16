import type { DocumentIndex } from "@/features/editor/model/document-index";
import { mapTokenValue } from "@/features/editor/model/map-token-value";
import type { TokenTypeViewModel } from "@/features/tokens/model/token/token-graph";
import type { Document } from "@repo/contracts/source-document";

export function mapTokenTypes(
  document: Document,
  index: DocumentIndex,
): TokenTypeViewModel[] {
  return [...document.tokenTypes]
    .sort((left, right) => {
      if (left.category !== right.category) {
        return left.category.localeCompare(right.category);
      }

      if (left.name !== right.name) return left.name.localeCompare(right.name);

      return left.kind.localeCompare(right.kind);
    })
    .map((tokenType) => {
      const tokens = [...(index.tokensByTypeId.get(tokenType.id) ?? [])].sort(
        (left, right) => left.order - right.order || left.id.localeCompare(right.id),
      );

      return {
        id: tokenType.id,
        parentTypeId: tokenType.parentTypeId,
        category: tokenType.category,
        type: tokenType.name,
        kind: tokenType.kind,
        values: tokens.map((token) => mapTokenValue(index, token, tokenType)),
      };
    });
}
