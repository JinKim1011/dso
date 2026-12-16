import type { Token } from "@repo/contracts/source-document";
import type { TokenReferenceSlot } from "@repo/contracts/validation/enum";
import type { DocumentIndex } from "@/features/editor/model/document-index";

export function findReferencedToken(
  index: DocumentIndex,
  tokenId: string,
  slot: TokenReferenceSlot,
): Token | null {
  const reference = index.referenceByTokenAndSlot.get(tokenId)?.get(slot);

  if (!reference) return null;

  const target = index.tokenById.get(reference.referencedTokenId);

  if (!target) {
    throw new Error(
      `Reference for token "${tokenId}" and slot "${slot}" points to missing token "${reference.referencedTokenId}".`,
    );
  }

  return target;
}

export function resolvePrimitiveValue(
  index: DocumentIndex,
  tokenId: string,
  slot: TokenReferenceSlot,
): string | undefined {
  const target = findReferencedToken(index, tokenId, slot);

  if (!target) return undefined;

  const targetType = index.tokenTypeById.get(target.tokenTypeId);

  if (!targetType || targetType.kind !== "primitive") {
    throw new Error(
      `Reference for token "${tokenId}" and slot "${slot}" must target a primitive token.`,
    );
  }

  if (target.value.kind !== "single") return undefined;

  return target.value.value;
}

export function getTokenReferenceMap(
  index: DocumentIndex,
  tokenId: string,
  slots: readonly TokenReferenceSlot[],
): Record<string, string> {
  const references: Record<string, string> = {};

  for (const slot of slots) {
    const target = findReferencedToken(index, tokenId, slot);

    if (target) references[slot] = target.id;
  }

  return references;
}
