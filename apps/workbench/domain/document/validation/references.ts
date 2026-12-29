import type { Document } from "@/domain/document/types";
import type { DocumentIndex } from "@/domain/document/index";
import type { TokenReferenceSlot } from "@/domain/document/enums";
import { isSupportedTokenReferenceSlot } from "@/domain/document/enums";
import { DocumentValidationError } from "@/domain/document/validation/errors";

function supportsSlot(
  slot: TokenReferenceSlot,
  category: string,
  kind: string,
): boolean {
  if (category === "color" || category === "shadow") {
    return kind === "semantic" && (slot === "light" || slot === "dark");
  }

  if (category === "typography") {
    return (
      kind === "semantic" &&
      (slot === "fontSize" || slot === "fontWeight" || slot === "lineHeight")
    );
  }

  return (
    kind === "semantic" &&
    ["spacing", "radius", "motion"].includes(category) &&
    slot === "value"
  );
}

function isCompatibleTarget(
  sourceCategory: string,
  sourceSlot: TokenReferenceSlot,
  targetCategory: string,
  targetName: string,
  targetKind: string,
): boolean {
  if (targetKind !== "primitive") return false;

  if (sourceCategory === "color" || sourceCategory === "shadow") {
    return (
      targetCategory === sourceCategory &&
      (sourceSlot === "light" || sourceSlot === "dark")
    );
  }

  if (sourceCategory === "typography") {
    const targetNameBySlot: Partial<Record<TokenReferenceSlot, string>> = {
      fontSize: "font-size",
      fontWeight: "font-weight",
      lineHeight: "line-height",
    };

    return (
      targetCategory === "typography" &&
      targetNameBySlot[sourceSlot] === targetName
    );
  }

  return (
    ["spacing", "radius", "motion"].includes(sourceCategory) &&
    targetCategory === sourceCategory &&
    sourceSlot === "value"
  );
}

export function validateDocumentReferences(
  document: Document,
  index: DocumentIndex,
): void {
  for (const reference of document.references) {
    const source = index.tokenById.get(reference.referencingTokenId);
    const target = index.tokenById.get(reference.referencedTokenId);

    if (!source) {
      throw new DocumentValidationError(
        "missing-token",
        `Reference source token "${reference.referencingTokenId}" does not exist.`,
        {
          tokenId: reference.referencingTokenId,
          slot: reference.slot,
          targetTokenId: reference.referencedTokenId,
        },
      );
    }

    if (!target) {
      throw new DocumentValidationError(
        "missing-token",
        `Reference target token "${reference.referencedTokenId}" does not exist.`,
        {
          tokenId: reference.referencingTokenId,
          slot: reference.slot,
          targetTokenId: reference.referencedTokenId,
        },
      );
    }

    if (reference.referencingTokenId === reference.referencedTokenId) {
      throw new DocumentValidationError(
        "incompatible-reference-target",
        `Token "${source.id}" cannot reference itself in slot "${reference.slot}".`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }

    const sourceType = index.tokenTypeById.get(source.tokenTypeId);
    const targetType = index.tokenTypeById.get(target.tokenTypeId);
    if (!sourceType || !targetType) continue;

    if (sourceType.kind === "primitive") {
      throw new DocumentValidationError(
        "primitive-reference-source",
        `Primitive token "${source.id}" cannot contain a semantic reference.`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }

    if (!isSupportedTokenReferenceSlot(reference.slot)) {
      throw new DocumentValidationError(
        "unsupported-reference-slot",
        `Reference slot "${reference.slot}" is unsupported.`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }

    if (!supportsSlot(reference.slot, sourceType.category, sourceType.kind)) {
      throw new DocumentValidationError(
        "unsupported-reference-slot",
        `Token "${source.id}" does not support reference slot "${reference.slot}".`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }

    if (
      !isCompatibleTarget(
        sourceType.category,
        reference.slot,
        targetType.category,
        targetType.name,
        targetType.kind,
      )
    ) {
      throw new DocumentValidationError(
        "incompatible-reference-target",
        `Token "${source.id}" reference target for slot "${reference.slot}" is incompatible.`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }

    if (target.value.kind !== "single") {
      throw new DocumentValidationError(
        "incompatible-reference-target",
        `Reference target token "${target.id}" must have a primitive single value.`,
        { tokenId: source.id, slot: reference.slot, targetTokenId: target.id },
      );
    }
  }
}
