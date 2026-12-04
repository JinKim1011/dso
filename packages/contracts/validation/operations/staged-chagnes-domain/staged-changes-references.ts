import type { TokenReference, TokenReferenceSlot } from "@repo/contracts/type";

export function referenceKey(tokenId: string, slot: TokenReferenceSlot): string {
  return JSON.stringify([tokenId.toLowerCase(), slot]);
}

export function sameId(left: string | null, right: string | null): boolean {
  return left?.toLowerCase() === right?.toLowerCase();
}

export function sameReference(left: TokenReference, right: TokenReference): boolean {
  return (
    sameId(left.referencingTokenId, right.referencingTokenId) &&
    sameId(left.referencedTokenId, right.referencedTokenId) &&
    sameId(left.projectId, right.projectId) &&
    left.slot === right.slot
  );
}
