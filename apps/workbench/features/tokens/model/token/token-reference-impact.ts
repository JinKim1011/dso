import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";
import type { TokenKind } from "@repo/contracts/validation/enum";

export function countTokenReferenceImpacts(
  graph: TokenGraphViewModel,
  rowId: string,
  kind: TokenKind,
): number {
  if (kind !== "primitive") return 0;

  return graph.tokenTypes.reduce(
    (count, tokenType) =>
      count +
      tokenType.values.reduce(
        (references, row) =>
          references +
          Object.values(row.references ?? {}).filter(
            (referencedTokenId) => referencedTokenId === rowId,
          ).length,
        0,
      ),
    0,
  );
}
