import type { StagedImpactGroup } from "@/features/tokens/model/staged/change/staged-change";
import {
  findRowById,
  removeRowFromModel,
  removeTokenAndClearIncomingReferences,
  replaceRowInModel,
  restoreRowInModel,
} from "@/features/tokens/model/staged/draft/staged-graph-model";
import type {
  TokenGraphViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token/token-graph";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";
import { useCallback, type Dispatch, type SetStateAction } from "react";

export type StagedModels = {
  baseModel: TokenGraphViewModel;
  draftModel: TokenGraphViewModel;
  impactGroups: StagedImpactGroup[];
};

type UseStagedDraftActionsProps = {
  models: StagedModels;
  setModels: Dispatch<SetStateAction<StagedModels>>;
  outcomeUnknown: boolean;
  setSaveError: Dispatch<SetStateAction<string | null>>;
};

export function useStagedDraftActions({
  models,
  setModels,
  outcomeUnknown,
  setSaveError,
}: UseStagedDraftActionsProps) {
  const updateRow = useCallback(
    (rowId: string, update: Partial<TokenValueViewModel>) => {
      if (outcomeUnknown) return;

      setSaveError(null);

      setModels((current) => ({
        ...current,
        draftModel: {
          ...current.draftModel,
          tokenTypes: current.draftModel.tokenTypes.map((tokenType) => ({
            ...tokenType,
            values: tokenType.values.map((value) =>
              value.id === rowId ? { ...value, ...update } : value,
            ),
          })),
        },
      }));
    },
    [outcomeUnknown, setModels, setSaveError],
  );

  const addToken = useCallback(
    (tokenTypeId: string): string => {
      if (outcomeUnknown) {
        throw new Error("Cannot add a token after an unknown push.");
      }

      const tokenType = models.draftModel.tokenTypes.find(
        (candidate) => candidate.id === tokenTypeId,
      );
      if (!tokenType) {
        throw new Error(`Token type "${tokenTypeId}" does not exist.`);
      }

      const tokenId = crypto.randomUUID();

      const existingNames = new Set(
        tokenType.values.map((row) => row.name.toLowerCase()),
      );
      let defaultName = "new-token";
      let suffix = 2;
      while (existingNames.has(defaultName)) {
        defaultName = `new-token-${suffix}`;
        suffix += 1;
      }

      const value: TokenValueViewModel["value"] =
        tokenType.kind === "primitive"
          ? { kind: "single", value: "" }
          : tokenType.category === "color" || tokenType.category === "shadow"
            ? { kind: "modes" }
            : tokenType.category === "typography"
              ? { kind: "typography" }
              : { kind: "single", value: "" };

      setSaveError(null);
      setModels((current) => ({
        ...current,
        draftModel: {
          ...current.draftModel,
          tokenTypes: current.draftModel.tokenTypes.map((candidate) =>
            candidate.id === tokenTypeId
              ? {
                  ...candidate,
                  values: [
                    ...candidate.values,
                    { id: tokenId, name: defaultName, value },
                  ],
                }
              : candidate,
          ),
        },
      }));
      return tokenId;
    },
    [models.draftModel.tokenTypes, outcomeUnknown, setModels, setSaveError],
  );

  const restoreImpactGroup = useCallback(
    (current: StagedModels, group: StagedImpactGroup): StagedModels => {
      let draftModel = restoreRowInModel(
        current.draftModel,
        current.baseModel,
        group.sourceTokenId,
      );
      for (const cleared of group.clearedReferences) {
        const row = findRowById(draftModel, cleared.tokenId);
        if (!row || row.references?.[cleared.slot] !== undefined) continue;
        draftModel = replaceRowInModel(draftModel, row.id, {
          ...row,
          references: {
            ...row.references,
            [cleared.slot]: cleared.beforeTokenId,
          },
        });
      }
      return {
        ...current,
        draftModel,
        impactGroups: current.impactGroups.filter(
          (candidate) => candidate.id !== group.id,
        ),
      };
    },
    [],
  );

  const discardImpactGroup = useCallback(
    (groupId: string) => {
      if (outcomeUnknown) return;
      setSaveError(null);
      setModels((current) => {
        const group = current.impactGroups.find((candidate) => candidate.id === groupId);
        return group ? restoreImpactGroup(current, group) : current;
      });
    },
    [outcomeUnknown, restoreImpactGroup, setModels, setSaveError],
  );

  const deleteToken = useCallback(
    (rowId: string) => {
      if (outcomeUnknown) return;
      setSaveError(null);
      setModels((current) => {
        if (!findRowById(current.draftModel, rowId)) return current;
        if (!findRowById(current.baseModel, rowId)) {
          return {
            ...current,
            draftModel: removeTokenAndClearIncomingReferences(
              current.draftModel,
              rowId,
            ),
            impactGroups: current.impactGroups.filter(
              (group) =>
                group.sourceTokenId !== rowId &&
                !group.affectedTokenIds.includes(rowId),
            ),
          };
        }

        const clearedReferences = current.draftModel.tokenTypes.flatMap((type) =>
          type.values.flatMap((row) =>
            tokenReferenceSlots.flatMap((slot) => {
              const beforeTokenId = row.references?.[slot];
              return beforeTokenId === rowId
                ? [{ tokenId: row.id, slot, beforeTokenId }]
                : [];
            }),
          ),
        );
        const affectedTokenIds = [
          ...new Set(clearedReferences.map((reference) => reference.tokenId)),
        ];
        let draftModel = removeRowFromModel(current.draftModel, rowId);
        for (const cleared of clearedReferences) {
          const row = findRowById(draftModel, cleared.tokenId);
          if (!row) continue;
          draftModel = replaceRowInModel(draftModel, row.id, {
            ...row,
            references: {
              ...row.references,
              [cleared.slot]: undefined,
            },
          });
        }

        return {
          ...current,
          draftModel,
          impactGroups: [
            ...current.impactGroups,
            {
              id: crypto.randomUUID(),
              kind: "delete",
              sourceTokenId: rowId,
              affectedTokenIds,
              clearedReferences,
            },
          ],
        };
      });
    },
    [outcomeUnknown, setModels, setSaveError],
  );

  const discardRow = useCallback(
    (rowId: string) => {
      if (outcomeUnknown) return;

      setSaveError(null);

      setModels((current) => {
        const baseRow = findRowById(current.baseModel, rowId);
        const impactGroup = current.impactGroups.find(
          (group) =>
            group.sourceTokenId === rowId || group.affectedTokenIds.includes(rowId),
        );
        if (impactGroup) {
          return restoreImpactGroup(current, impactGroup);
        }

        return baseRow
          ? {
              ...current,
              draftModel: replaceRowInModel(current.draftModel, rowId, baseRow),
            }
          : {
              ...current,
              draftModel: removeTokenAndClearIncomingReferences(
                current.draftModel,
                rowId,
              ),
            };
      });
    },
    [outcomeUnknown, restoreImpactGroup, setModels, setSaveError],
  );

  const resetDraft = useCallback(() => {
    if (outcomeUnknown) return;

    setSaveError(null);
    setModels((current) => ({
      ...current,
      draftModel: current.baseModel,
      impactGroups: [],
    }));
  }, [outcomeUnknown, setModels, setSaveError]);

  return {
    updateRow,
    addToken,
    deleteToken,
    discardRow,
    discardImpactGroup,
    resetDraft,
  };
}
