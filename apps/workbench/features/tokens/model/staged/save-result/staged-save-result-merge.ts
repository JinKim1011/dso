import type {
  TokenGraphViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import type { TokenReferenceSlot } from "@repo/contracts/type";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";

export function sameSavedValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function mergeSavedTokenRow({
  persisted,
  submitted,
  current,
}: {
  persisted: TokenValueViewModel;
  submitted: TokenValueViewModel;
  current: TokenValueViewModel;
}): TokenValueViewModel {
  const merged: TokenValueViewModel = {
    ...persisted,
    name: current.name === submitted.name ? persisted.name : current.name,
    value: sameSavedValue(current.value, submitted.value)
      ? persisted.value
      : current.value,
  };

  const mergedReferences: Partial<Record<TokenReferenceSlot, string>> = {};

  for (const slot of tokenReferenceSlots) {
    const currentId = current.references?.[slot];
    const target =
      currentId === submitted.references?.[slot]
        ? persisted.references?.[slot]
        : currentId;

    if (target !== undefined) mergedReferences[slot] = target;
  }

  merged.references = Object.keys(mergedReferences).length ? mergedReferences : undefined;

  return merged;
}

export function findStagedRow(
  model: TokenGraphViewModel,
  rowId: string,
): TokenValueViewModel | undefined {
  for (const type of model.tokenTypes) {
    const row = type.values.find((candidate) => candidate.id === rowId);

    if (row) return row;
  }

  return undefined;
}
