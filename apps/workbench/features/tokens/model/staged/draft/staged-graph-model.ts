import type {
  ChangedRow,
  StagedImpactGroup,
} from "@/features/tokens/model/staged/change/staged-change";
import {
  buildCreateStagedTokenChange,
  buildDeleteStagedTokenChange,
  buildStagedTokenChange,
} from "@/features/tokens/model/staged/change/staged-change-diff";
import type {
  TokenGraphViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";

function buildRowIndex(model: TokenGraphViewModel) {
  const index = new Map<string, TokenValueViewModel>();

  for (const tokenType of model.tokenTypes) {
    for (const value of tokenType.values) {
      index.set(value.id, value);
    }
  }

  return index;
}

export function buildChangedRows(
  baseModel: TokenGraphViewModel,
  draftModel: TokenGraphViewModel,
  impactGroups: readonly StagedImpactGroup[] = [],
): ChangedRow[] {
  const baseIndex = buildRowIndex(baseModel);
  const draftIndex = buildRowIndex(draftModel);
  const changedRows: ChangedRow[] = [];

  for (const tokenType of draftModel.tokenTypes) {
    for (const draftRow of tokenType.values) {
      const baseRow = baseIndex.get(draftRow.id);

      if (!baseRow) {
        changedRows.push({
          operation: "create",
          rowId: draftRow.id,
          nameBefore: "",
          nameAfter: draftRow.name,
          category: tokenType.category,
          kind: tokenType.kind,
          tokenType: tokenType.type,
          tokenTypeId: tokenType.id,
          after: draftRow,
          change: buildCreateStagedTokenChange(tokenType.id, draftRow),
        });
        continue;
      }

      const change = buildStagedTokenChange(baseRow, draftRow);

      if (!change) continue;

      changedRows.push({
        operation: "update",
        rowId: draftRow.id,
        nameBefore: baseRow.name,
        nameAfter: draftRow.name,
        category: tokenType.category,
        kind: tokenType.kind,
        tokenType: tokenType.type,
        tokenTypeId: tokenType.id,
        before: baseRow,
        after: draftRow,
        change,
        impactGroupId: impactGroups.find(
          (group) =>
            group.affectedTokenIds.includes(draftRow.id) &&
            group.clearedReferences.some(
              (reference) => reference.tokenId === draftRow.id,
            ),
        )?.id,
      });
    }
  }

  for (const tokenType of baseModel.tokenTypes) {
    for (const baseRow of tokenType.values) {
      if (draftIndex.has(baseRow.id)) continue;
      changedRows.push({
        operation: "delete",
        rowId: baseRow.id,
        nameBefore: baseRow.name,
        nameAfter: "",
        category: tokenType.category,
        kind: tokenType.kind,
        tokenType: tokenType.type,
        tokenTypeId: tokenType.id,
        before: baseRow,
        change: buildDeleteStagedTokenChange(baseRow),
        impactGroupId: impactGroups.find((group) => group.sourceTokenId === baseRow.id)
          ?.id,
      });
    }
  }

  return changedRows;
}

export function findRowById(
  model: TokenGraphViewModel,
  rowId: string,
): TokenValueViewModel | undefined {
  for (const tokenType of model.tokenTypes) {
    const found = tokenType.values.find((value) => value.id === rowId);

    if (found) return found;
  }

  return undefined;
}

export function replaceRowInModel(
  model: TokenGraphViewModel,
  rowId: string,
  replacement: TokenValueViewModel,
): TokenGraphViewModel {
  return {
    ...model,
    tokenTypes: model.tokenTypes.map((tokenType) => ({
      ...tokenType,
      values: tokenType.values.map((value) => (value.id === rowId ? replacement : value)),
    })),
  };
}

export function removeRowFromModel(
  model: TokenGraphViewModel,
  rowId: string,
): TokenGraphViewModel {
  return {
    ...model,
    tokenTypes: model.tokenTypes.map((tokenType) => ({
      ...tokenType,
      values: tokenType.values.filter((value) => value.id !== rowId),
    })),
  };
}

export function removeTokenAndClearIncomingReferences(
  model: TokenGraphViewModel,
  rowId: string,
): TokenGraphViewModel {
  let draftModel = removeRowFromModel(model, rowId);

  for (const tokenType of model.tokenTypes) {
    for (const row of tokenType.values) {
      const clearedSlots = tokenReferenceSlots.filter(
        (slot) => row.references?.[slot] === rowId,
      );
      if (clearedSlots.length === 0) continue;

      const references = { ...row.references };
      for (const slot of clearedSlots) {
        references[slot] = undefined;
      }
      draftModel = replaceRowInModel(draftModel, row.id, {
        ...row,
        references,
      });
    }
  }

  return draftModel;
}

export function restoreRowInModel(
  model: TokenGraphViewModel,
  baseModel: TokenGraphViewModel,
  rowId: string,
): TokenGraphViewModel {
  const baseType = baseModel.tokenTypes.find((type) =>
    type.values.some((row) => row.id === rowId),
  );
  const baseRow = baseType?.values.find((row) => row.id === rowId);
  if (!baseType || !baseRow) return removeRowFromModel(model, rowId);

  return {
    ...model,
    tokenTypes: model.tokenTypes.map((tokenType) => {
      if (tokenType.id !== baseType.id) return tokenType;
      const baseIndex = baseType.values.findIndex((row) => row.id === rowId);
      const values = tokenType.values.filter((row) => row.id !== rowId);
      values.splice(Math.min(baseIndex, values.length), 0, baseRow);
      return { ...tokenType, values };
    }),
  };
}
