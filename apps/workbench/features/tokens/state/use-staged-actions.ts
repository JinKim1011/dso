import { buildPublishedStagedBaseModel } from "@/features/tokens/adapters/publish/build-published-staged-base-model";
import { parsePublishedStagedResult } from "@/features/tokens/adapters/publish/parse-published-staged-result";
import { reconcilePublishedDraft } from "@/features/tokens/model/staged/save-result/staged-save-result-reconciliation";
import {
  clearPersistedPendingPublish,
  persistPendingPublish,
  type PersistedPendingPublish,
} from "@/features/tokens/adapters/storage/staged-draft-storage";
import { readStagedPublishErrorMessage } from "@/features/tokens/adapters/publish/staged-publish-error";
import { prepareStagedPublish } from "@/features/tokens/model/staged/publish/prepare-staged-publish";
import {
  useStagedDraftActions,
  type StagedModels,
} from "@/features/tokens/state/use-staged-draft-actions";
import { useStagedPendingPublish } from "@/features/tokens/state/use-staged-pending-publish";
import { Toaster } from "@repo/ui";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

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
  const [completion, setCompletion] = useState(0);
  const busy = useRef(false);
  const { pendingPublish, outcomeUnknown, setOutcomeUnknown } = useStagedPendingPublish({
    restoredPendingPublish,
    setSaveError,
  });

  useLayoutEffect(() => {
    if (!isApplying) busy.current = false;
  }, [isApplying, completion]);

  const draftActions = useStagedDraftActions({
    models,
    setModels,
    outcomeUnknown,
    setSaveError,
  });

  const applyDraft = useCallback(async (): Promise<Response> => {
    if (!canApply) {
      return new Response("Draft is not ready to push.", { status: 409 });
    }
    if (busy.current) {
      return new Response("A push is already in progress.", { status: 409 });
    }

    const currentPending = pendingPublish.current;
    const prepared = prepareStagedPublish({
      projectId,
      baseModel: models.baseModel,
      draftModel: models.draftModel,
      impactGroups: models.impactGroups,
      currentPending,
    });
    if (!prepared.ok) {
      setSaveError(prepared.message);
      return new Response(prepared.message, { status: prepared.status });
    }

    const { request, requestBaseBody, submittedBaseModel, submittedDraftModel } =
      prepared;
    const bodyToSend = prepared.requestBody;

    const persisted =
      currentPending !== null ||
      persistPendingPublish(projectId, {
        requestId: request.requestId,
        requestBody: bodyToSend,
        requestBaseBody,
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
      requestBaseBody,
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
        const serverMessage = await readStagedPublishErrorMessage(response);
        if (serverMessage) message = serverMessage;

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
      const result = parsePublishedStagedResult(payload, request, submittedBaseModel);

      pendingPublish.current = null;
      clearPersistedPendingPublish(projectId);
      setOutcomeUnknown(false);
      onPendingPublishResolved();

      setModels((current) => {
        const baseModel = buildPublishedStagedBaseModel({
          base: current.baseModel,
          projectId,
          result,
        });

        const draftModel = reconcilePublishedDraft({
          draft: current.draftModel,
          submitted: submittedDraftModel,
          baseModel,
          result,
        });

        return {
          baseModel,
          draftModel,
          impactGroups: [],
        };
      });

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
  }, [
    canApply,
    models,
    onPendingPublishResolved,
    pendingPublish,
    projectId,
    setModels,
    setOutcomeUnknown,
  ]);

  return {
    ...draftActions,
    applyDraft,
    isApplying,
    saveError,
    outcomeUnknown,
  };
}
