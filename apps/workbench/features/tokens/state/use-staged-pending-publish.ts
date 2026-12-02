import type { PersistedPendingPublish } from "@/features/tokens/state/staged-draft-storage";
import type { PendingStagedPublish } from "@/features/tokens/state/staged-publish-request";
import { parsePublishStagedChangesRequest } from "@repo/contracts/validation/operations/staged-changes";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

type UseStagedPendingPublishProps = {
  restoredPendingPublish: PersistedPendingPublish | null;
  setSaveError: Dispatch<SetStateAction<string | null>>;
};

export function useStagedPendingPublish({
  restoredPendingPublish,
  setSaveError,
}: UseStagedPendingPublishProps) {
  const pendingPublish = useRef<PendingStagedPublish | null>(null);
  const [outcomeUnknown, setOutcomeUnknown] = useState(false);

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
  }, [restoredPendingPublish, setSaveError]);

  return {
    pendingPublish,
    outcomeUnknown,
    setOutcomeUnknown,
  };
}
