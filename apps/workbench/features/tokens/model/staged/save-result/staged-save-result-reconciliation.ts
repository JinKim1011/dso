import type { SavedRows } from "@/features/tokens/model/staged/publish/staged-published-result-validation";
import {
  findStagedRow,
  mergeSavedTokenRow,
} from "@/features/tokens/model/staged/save-result/staged-save-result-merge";
import type { TokenGraphViewModel } from "@/features/tokens/model/token/token-graph";

export function reconcilePublishedDraft({
  draft,
  submitted,
  baseModel,
  result,
}: {
  draft: TokenGraphViewModel;
  submitted: TokenGraphViewModel;
  baseModel: TokenGraphViewModel;
  result: SavedRows;
}): TokenGraphViewModel {
  const savedIds = new Set(result.tokens.map((token) => token.id.toLowerCase()));
  const deletedIds = new Set(
    result.deletedTokenIds.map((tokenId) => tokenId.toLowerCase()),
  );

  return {
    ...draft,
    tokenTypes: draft.tokenTypes.map((draftType) => {
      const baseType = baseModel.tokenTypes.find((type) => type.id === draftType.id);

      const survivingValues = draftType.values
        .filter((current) => !deletedIds.has(current.id.toLowerCase()))
        .map((current) => {
          if (!savedIds.has(current.id.toLowerCase())) return current;
          const submittedRow = findStagedRow(submitted, current.id);
          const persistedRow = findStagedRow(baseModel, current.id);
          if (!submittedRow || !persistedRow) {
            throw new Error("Saved token is missing from draft.");
          }
          return mergeSavedTokenRow({
            persisted: persistedRow,
            submitted: submittedRow,
            current,
          });
        });

      for (const created of baseType?.values ?? []) {
        if (
          deletedIds.has(created.id.toLowerCase()) ||
          survivingValues.some((row) => row.id === created.id)
        ) {
          continue;
        }
        const submittedRow = findStagedRow(submitted, created.id);
        if (submittedRow) survivingValues.push(submittedRow);
      }

      return { ...draftType, values: survivingValues };
    }),
  };
}
