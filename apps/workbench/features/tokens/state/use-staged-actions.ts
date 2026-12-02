import type {
  TokenGraphViewModel,
  TokenValueViewModel,
} from "@/features/tokens/model/token-graph";
import type { StagedImpactGroup } from "@/features/tokens/model/staged/staged-change";
import {
  clearPersistedPendingPublish,
  persistPendingPublish,
  type PersistedPendingPublish,
} from "@/features/tokens/state/staged-draft-storage";
import {
  buildChangedRows,
  findRowById,
  removeRowFromModel,
  replaceRowInModel,
  restoreRowInModel,
} from "@/features/tokens/state/staged-graph-model";
import {
  parsePublishedRows,
  reconcileSavedRows,
} from "@/features/tokens/state/staged-save-result";
import type { PublishStagedChangesRequest } from "@repo/contracts/operation";
import { CONTRACT_LIMITS } from "@repo/contracts/validation/limit";
import { isRecord } from "@repo/contracts/validation/operations/common";
import { parsePublishStagedChangesRequest } from "@repo/contracts/validation/operations/staged-changes";
import { tokenReferenceSlots } from "@repo/contracts/validation/token-reference-slots";
import { Toaster } from "@repo/ui";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

export type StagedModels = {
  baseModel: TokenGraphViewModel;
  draftModel: TokenGraphViewModel;
  impactGroups: StagedImpactGroup[];
};

type UseStagedManifestActionsProps = {
  projectId: string;
  canApply: boolean;
  models: StagedModels;
  setModels: Dispatch<SetStateAction<StagedModels>>;
  restoredPendingPublish: PersistedPendingPublish | null;
  onPendingPublishResolved: () => void;
};

export function useStagedActions({
  projectId,
  canApply,
  models,
  setModels,
  restoredPendingPublish,
  onPendingPublishResolved,
}: UseStagedManifestActionsProps) {
  const [isApplying, setIsApplying] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);
  const [completion, setCompletion] = useState(0);
  const busy = useRef(false);
  const pendingPublish = useRef<{
    request: PublishStagedChangesRequest;
    requestBody: string;
    requestBaseBody: string;
    submittedBaseModel: TokenGraphViewModel;
    submittedDraftModel: TokenGraphViewModel;
    impactGroups: StagedImpactGroup[];
  } | null>(null);

  useEffect(() => {
    if (!restoredPendingPublish) return;

    const parsed = parsePublishStagedChangesRequest(
      JSON.parse(restoredPendingPublish.requestBody),
    );

    if (!parsed.success) return;

    pendingPublish.current = {
      request: parsed.value,
      requestBody: restoredPendingPublish.requestBody,
      requestBaseBody: restoredPendingPublish.requestBaseBody,
      submittedBaseModel: restoredPendingPublish.submittedBaseModel,
      submittedDraftModel: restoredPendingPublish.submittedDraftModel,
      impactGroups: restoredPendingPublish.impactGroups,
    };

    setOutcomeUnknown(true);

    setSaveError("Push outcome is unknown. Your draft was preserved. Retry without it.");
  }, [restoredPendingPublish]);

  useLayoutEffect(() => {
    if (!isApplying) busy.current = false;
  }, [isApplying, completion]);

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

    [outcomeUnknown, setModels],
  );

  const addToken = useCallback(
    (tokenTypeId: string): string => {
      if (outcomeUnknown) throw new Error("Cannot add a token after an unknown push.");

      const tokenType = models.draftModel.tokenTypes.find(
        (candidate) => candidate.id === tokenTypeId,
      );
      if (!tokenType) throw new Error(`Token type "${tokenTypeId}" does not exist.`);

      const tokenId = crypto.randomUUID();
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
                  values: [...candidate.values, { id: tokenId, name: "", value }],
                }
              : candidate,
          ),
        },
      }));
      return tokenId;
    },
    [models.draftModel.tokenTypes, outcomeUnknown, setModels],
  );

  const discardImpactGroup = useCallback(
    (groupId: string) => {
      if (outcomeUnknown) return;
      setSaveError(null);
      setModels((current) => {
        const group = current.impactGroups.find((candidate) => candidate.id === groupId);
        if (!group) return current;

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
            (candidate) => candidate.id !== groupId,
          ),
        };
      });
    },
    [outcomeUnknown, setModels],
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
            draftModel: removeRowFromModel(current.draftModel, rowId),
            impactGroups: current.impactGroups.filter(
              (group) => group.sourceTokenId !== rowId,
            ),
          };
        }

        const groupId = crypto.randomUUID();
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
              id: groupId,
              kind: "delete",
              sourceTokenId: rowId,
              affectedTokenIds,
              clearedReferences,
            },
          ],
        };
      });
    },
    [outcomeUnknown, setModels],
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
          let draftModel = restoreRowInModel(
            current.draftModel,
            current.baseModel,
            impactGroup.sourceTokenId,
          );
          for (const cleared of impactGroup.clearedReferences) {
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
              (group) => group.id !== impactGroup.id,
            ),
          };
        }

        return baseRow
          ? {
              ...current,
              draftModel: replaceRowInModel(current.draftModel, rowId, baseRow),
            }
          : {
              ...current,
              draftModel: removeRowFromModel(current.draftModel, rowId),
            };
      });
    },

    [outcomeUnknown, setModels],
  );

  const resetDraft = useCallback(() => {
    if (outcomeUnknown) return;

    setSaveError(null);

    setModels((current) => ({
      ...current,
      draftModel: current.baseModel,
      impactGroups: [],
    }));
  }, [outcomeUnknown, setModels]);

  const applyDraft = useCallback(async (): Promise<Response> => {
    if (!canApply) {
      return new Response("Draft is not ready to push.", { status: 409 });
    }

    if (busy.current)
      return new Response("A push is already in progress.", { status: 409 });

    const currentPending = pendingPublish.current;

    const rows = currentPending
      ? []
      : buildChangedRows(models.baseModel, models.draftModel, models.impactGroups);

    if (!currentPending && rows.length === 0) {
      const message = "No staged changes.";

      setSaveError(message);

      return new Response(message, { status: 400 });
    }

    const requestBase = {
      projectId,
      changes: rows.map((row) => row.change),
    };

    const request = currentPending?.request ?? {
      requestId: crypto.randomUUID(),
      ...requestBase,
    };

    const requestBody = currentPending?.requestBaseBody ?? JSON.stringify(requestBase);

    const bodyToSend = currentPending?.requestBody ?? JSON.stringify(request);

    const submittedBaseModel = currentPending?.submittedBaseModel ?? models.baseModel;

    const submittedDraftModel = currentPending?.submittedDraftModel ?? models.draftModel;

    if (
      request.changes.length > CONTRACT_LIMITS.collectionItems ||
      new TextEncoder().encode(bodyToSend).byteLength > CONTRACT_LIMITS.requestBodyBytes
    ) {
      const message =
        "The staged batch exceeds the push limit. Reduce the number or size of staged changes before pushing.";

      setSaveError(message);

      return new Response(message, { status: 413 });
    }

    const persisted =
      currentPending !== null ||
      persistPendingPublish(projectId, {
        requestId: request.requestId,
        requestBody: bodyToSend,
        requestBaseBody: requestBody,
        submittedBaseModel,
        submittedDraftModel,
        impactGroups: models.impactGroups,
      });
    if (!persisted) {
      pendingPublish.current = null;

      setSaveError(
        "The push could not be saved for safe retry. Nothing was sent. Please try again.",
      );

      return new Response("The push could not be persisted.", { status: 503 });
    }

    pendingPublish.current = {
      request,
      requestBody: bodyToSend,
      requestBaseBody: requestBody,
      submittedBaseModel,
      submittedDraftModel,
      impactGroups: models.impactGroups,
    };

    busy.current = true;

    setIsApplying(true);

    setSaveError(null);

    try {
      const response = await fetch("/api/releases/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-DSO-CSRF": "1" },
        body: bodyToSend,
      });

      if (!response.ok) {
        let message = `Push failed (${response.status}). Your draft was preserved.`;

        try {
          const payload: unknown = await response.clone().json();

          if (
            isRecord(payload) &&
            isRecord(payload.error) &&
            typeof payload.error.message === "string"
          ) {
            message = `${payload.error.message} Your draft was preserved.`;

            if (Array.isArray(payload.error.issues)) {
              const details = payload.error.issues
                .filter(isRecord)
                .map((issue) =>
                  [
                    typeof issue.tokenId === "string" ? issue.tokenId : undefined,
                    typeof issue.field === "string" ? issue.field : undefined,
                    typeof issue.message === "string" ? issue.message : undefined,
                  ]
                    .filter(Boolean)
                    .join(": "),
                )
                .filter(Boolean);

              if (details.length) message += ` ${details.join("; ")}`;
            }
          }
        } catch (error) {
          console.warn("Could not read push error response.", error);
        }
        if (response.status === 408 || response.status >= 500) {
          setOutcomeUnknown(true);

          message += " The push outcome is unknown. Retry without changing the draft.";
        } else {
          clearPersistedPendingPublish(projectId);

          pendingPublish.current = null;

          setOutcomeUnknown(false);

          onPendingPublishResolved();
        }
        setSaveError(message);
        return response;
      }

      const payload: unknown = await response.clone().json();

      const result = parsePublishedRows(payload, request, submittedBaseModel);

      pendingPublish.current = null;

      clearPersistedPendingPublish(projectId);

      setOutcomeUnknown(false);

      onPendingPublishResolved();

      reconcileSavedRows(
        submittedBaseModel,
        submittedDraftModel,
        submittedDraftModel,
        projectId,
        result,
      );

      setModels((current) => ({
        ...reconcileSavedRows(
          current.baseModel,
          current.draftModel,
          submittedDraftModel,
          projectId,
          result,
        ),
        impactGroups: [],
      }));

      Toaster.toast.success("Staged changes pushed successfully");

      return response;
    } catch (error) {
      console.error("Push request or response failed.", error);

      setOutcomeUnknown(true);

      setSaveError(
        "Push outcome is unknown. Your draft was preserved. Retry without changing it.",
      );

      return new Response("Push outcome is unknown.", { status: 503 });
    } finally {
      setIsApplying(false);

      setCompletion((current) => current + 1);
    }
  }, [canApply, models, onPendingPublishResolved, projectId, setModels]);

  return {
    updateRow,
    addToken,
    deleteToken,
    discardRow,
    discardImpactGroup,
    resetDraft,
    applyDraft,
    isApplying,
    saveError,
    outcomeUnknown,
  };
}
